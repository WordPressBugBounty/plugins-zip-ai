/**
 * ZipWP MCP — Vibe Editing v2: shared editor utilities.
 *
 * The ONE source of truth for helpers the editor handlers (get-context,
 * apply-change, get/set-scripts, get/set-styles) need identically — so they can
 * never drift:
 *   - currentPostId: the live post id from the editor store, with the same
 *     null-guard. apply-change uses it for the two-tab post_id guard;
 *     get-context returns it in the response.
 *   - editorSelect / editorDispatch: the null-guarded `core/editor` store
 *     select/dispatch accessors. styles read the editing session through these
 *     (getEditedPostAttribute / editPost).
 *   - currentMeta: the live post meta object from the session (or {}), the
 *     read side of the session-scoped styles write.
 *   - blockEditorSelect / blockEditorDispatch / rootClientId: the null-guarded
 *     `core/block-editor` store accessors + the page root container's clientId.
 *     get/set-scripts read/patch a block's `spectraCustomJS` attribute through
 *     these (getBlockAttributes / updateBlockAttributes).
 *   - bannedVisualAttrs / isBannedVisualAttr: the 8 GBS-banned per-block visual
 *     styling props (style, *Color(Hover), boxShadow(Hover), styleAttributes) —
 *     styling lives in `className` ONLY (the Spectra GBS JIT grammar). apply-change
 *     strips them from an incoming attrs write; get-context omits them from the
 *     authorable attr-keys it advertises. ONE list so the two can never drift
 *     (mirrors Laravel's StrictAttrValidator). The 8 props are a sanctioned
 *     constant, not an allowlist — every OTHER attr is decided by the registry.
 *   - isJsCapable: is `spectraCustomJS` actually a registered attribute on this
 *     block type? spectra-blocks-pro only registers it on spectra/spectra-pro
 *     blocks + core/image + core/heading (global-styles/helpers.js
 *     SUPPORTED_BLOCKS) — writing it anywhere else paints the session but is
 *     dropped on Save. Read LIVE off `wp.blocks.getBlockType`, not a mirrored
 *     name list, so it can't drift from whatever the plugin actually registered.
 *
 * Dual-mode: attaches to window.zipwpEditorShared in the browser; CommonJS
 * export for jest.
 *
 * Load order: enqueued before the editor handlers in source mode
 * (react-manager.php) and concatenated ahead of handler.js in the production
 * grunt bundle (matches the `tools/**\/*-utils.js` glob). The handlers also
 * resolve it lazily at call time, so a missing global degrades consistently
 * (post id -> null = the two-tab guard no-ops, exactly as a null
 * getCurrentPostId() would).
 *
 * @package
 */
( function () {
    'use strict';

    function editorSelect() {
        return ( typeof window !== 'undefined' && window.wp && window.wp.data && window.wp.data.select )
            ? window.wp.data.select( 'core/editor' )
            : null;
    }

    function editorDispatch() {
        return ( typeof window !== 'undefined' && window.wp && window.wp.data && window.wp.data.dispatch )
            ? window.wp.data.dispatch( 'core/editor' )
            : null;
    }

    function currentPostId() {
        const editor = editorSelect();
        return editor && typeof editor.getCurrentPostId === 'function'
            ? editor.getCurrentPostId()
            : null;
    }

    // SEC-2 two-tab guard, shared by every handler that writes the open post: a
    // brain-stamped post id the live editor cannot confirm is a refusal (fail
    // closed). Returns null when the write may proceed.
    function postIdRefusal( expectedPostId ) {
        if ( expectedPostId === null || expectedPostId === undefined ) {
            return null;
        }
        const live = currentPostId();
        if ( live === null || live === undefined ) {
            return { reason: 'post_id_unresolvable', detail: 'expected=' + expectedPostId + ',live=null', live: null };
        }
        if ( Number( live ) !== Number( expectedPostId ) ) {
            return { reason: 'post_id_mismatch', detail: 'expected=' + expectedPostId + ',live=' + live, live };
        }
        return null;
    }

    // The live post meta object from the editing session (or {} when absent) —
    // the read side of the session-scoped scripts/styles write.
    function currentMeta( sel ) {
        const meta = sel && sel.getEditedPostAttribute ? sel.getEditedPostAttribute( 'meta' ) : null;
        return meta && typeof meta === 'object' ? meta : {};
    }

    // The null-guarded `core/block-editor` store — the read/write side of a
    // block's attributes (get/set-scripts operate on `spectraCustomJS`, an attr).
    // Edits through it are inherently session-scoped: in-memory now, persisted on
    // Save, discarded with the session (same model apply-change uses).
    function blockEditorSelect() {
        return ( typeof window !== 'undefined' && window.wp && window.wp.data && window.wp.data.select )
            ? window.wp.data.select( 'core/block-editor' )
            : null;
    }
    function blockEditorDispatch() {
        return ( typeof window !== 'undefined' && window.wp && window.wp.data && window.wp.data.dispatch )
            ? window.wp.data.dispatch( 'core/block-editor' )
            : null;
    }

    // The page root container's clientId — the first top-level block — the
    // default owner for page-wide JS when no clientId is passed. null when the
    // tree is empty or the store is absent.
    function rootClientId( sel ) {
        const order = sel && sel.getBlockOrder ? sel.getBlockOrder() : null;
        return Array.isArray( order ) && order.length > 0 ? order[ 0 ] : null;
    }

    // canEditBlock reads lock.edit only. Content shared with other pages (a
    // synced pattern's or template part's inner blocks, an overridable one
    // included) is off-limits to an AI op even when no lock attribute says so;
    // the synced pattern / template part block ITSELF stays editable as a page
    // block. Editing mode follows the editor: 'disabled' takes nothing (in
    // zoom-out, every block below a section), 'contentOnly' (an inserted
    // pattern's blocks, a focused section, a section in zoom-out) takes
    // attribute and text edits but no structural change.
    const SHARED_CONTENT_HOSTS = { 'core/block': true, 'core/template-part': true };
    function insideSharedContent( sel, id ) {
        if ( typeof sel.getBlockParents !== 'function' ) {
            return false;
        }
        return ( sel.getBlockParents( id ) || [] ).some( function ( p ) {
            const b = sel.getBlock( p );
            return !! ( b && SHARED_CONTENT_HOSTS[ b.name ] );
        } );
    }
    // Why an AI op may not touch a block: '' (it may), 'shared' (content other
    // pages share), 'editing_mode' (the editor's current view allows no such
    // change). `structural` = insert / remove / move / replace (anything but an
    // edit of the block's own attributes).
    function aiLockCause( sel, id, structural ) {
        if ( insideSharedContent( sel, id ) ) {
            return 'shared';
        }
        const mode = typeof sel.getBlockEditingMode === 'function' ? sel.getBlockEditingMode( id ) : 'default';
        if ( mode === 'disabled' || ( structural && mode === 'contentOnly' ) ) {
            return 'editing_mode';
        }
        return '';
    }
    function isAiEditable( sel, id, structural ) {
        return aiLockCause( sel, id, structural ) === '';
    }
    // A container accepts AI-added (or moved-in) children unless it is shared
    // content, sits inside it, or is disabled. A contentOnly root still takes
    // them, as in core: with "Show template" on, core/post-content itself is
    // contentOnly and every page section lives under it.
    function insertLockCause( sel, root ) {
        if ( ! root ) {
            return '';
        }
        const b = sel.getBlock( root );
        if ( b && SHARED_CONTENT_HOSTS[ b.name ] ) {
            return 'shared';
        }
        return aiLockCause( sel, root, false );
    }
    function isAiInsertableRoot( sel, root ) {
        return insertLockCause( sel, root ) === '';
    }

    // The 13 GBS-banned per-block visual styling props. Per-block styling lives in
    // `className` ONLY (the Spectra GBS JIT grammar); these are never authorable
    // attrs even when a block's registry declares them. A sanctioned constant —
    // every OTHER attribute's validity is decided by the registry (getBlockType).
    //
    // HARDCODED MIRROR of config/spectra-contract.json `banned_attrs.keys` in the
    // api-scs-credits-system repo (the SSOT the brain zod + Laravel validator read).
    // Kept in lockstep by hand for now; a generated artifact + cross-repo CI pin is
    // the sanctioned fix (drift here is otherwise silent — apply_change attrs bypass
    // Laravel's validator, so this client strip is the editor's only write-point guard
    // besides the brain denylist). Per the contract's `notes.update_ops`, the full
    // 13-key ban applies name-agnostically on the clientId-targeted apply_change path
    // (no block name at validation time); insert/replace BlockSpecs carry a `name` and
    // are scope-aware (srfm/* exempt) — that scope-awareness is a separate follow-up.
    const bannedVisualAttrs = [
        'style', 'styleAttributes',
        'backgroundColor', 'backgroundColorHover',
        'boxShadow', 'boxShadowHover',
        'textColor', 'textColorHover',
        'numberColor', 'numberColorHover',
        'borderHover', 'iconColorHover',
        'backgroundGradientHover',
    ];
    function isBannedVisualAttr( key ) {
        return bannedVisualAttrs.indexOf( key ) !== -1;
    }

    // HARDCODED MIRROR of config/spectra-contract.json `style_settings` (the same
    // repo as `banned_attrs` above), the one exception to the `style` ban: settings a
    // block keeps in its own `style` that are no CSS. Spectra's Slider keeps its
    // slides per view and the gap between slides there, desktop at the root of
    // `style`, tablet and phone under its `@tablet` / `@mobile` states, and hands them
    // to Swiper; the converter writes them there for a slider the AI wrote.
    const styleSettings = { 'spectra/slider': [ 'slidesPerView', 'spaceBetween' ] };
    const styleSettingStates = [ '@tablet', '@mobile' ];

    // The block's own `style` reduced to the settings it may keep there, or
    // undefined when the block keeps none or the style holds none of them.
    function styleSettingsOf( blockName, style ) {
        const keys = styleSettings[ blockName ];
        const isObject = ( v ) => !! v && typeof v === 'object' && ! Array.isArray( v );
        if ( ! keys || ! isObject( style ) ) {
            return undefined;
        }
        const pick = ( from ) => {
            const kept = {};
            keys.forEach( function ( k ) {
                if ( from[ k ] !== undefined ) {
                    kept[ k ] = from[ k ];
                }
            } );
            return kept;
        };
        const out = pick( style );
        styleSettingStates.forEach( function ( state ) {
            if ( isObject( style[ state ] ) ) {
                const kept = pick( style[ state ] );
                if ( Object.keys( kept ).length > 0 ) {
                    out[ state ] = kept;
                }
            }
        } );
        return Object.keys( out ).length > 0 ? out : undefined;
    }

    // True when this block type actually persists `spectraCustomJS` (the
    // registry, not a mirrored name list — see the file header).
    function isJsCapable( blockName ) {
        const blocks = ( typeof window !== 'undefined' && window.wp && window.wp.blocks ) ? window.wp.blocks : null;
        if ( ! blocks || typeof blocks.getBlockType !== 'function' || typeof blockName !== 'string' ) {
            return false;
        }
        const blockType = blocks.getBlockType( blockName );
        return !! ( blockType && blockType.attributes &&
            Object.prototype.hasOwnProperty.call( blockType.attributes, 'spectraCustomJS' ) );
    }

    // ── Dependents (reverse edges) ──────────────────────────────────────────
    // The editor resolves OWNERSHIP (which layer owns a property) but never
    // DEPENDENTS ("who else relies on the resource I'm about to change"). These
    // pure helpers compute a mutating write's blast radius from the LIVE tree —
    // no persistent index — so a destructive/shared write can surface its impact
    // as a structured signal (act-first: the model informs the user, it doesn't
    // silently break things). SSOT here so every handler reads dependents identically.

    // Every id a block's JS references — `getElementById('x')` or a `#x` inside a
    // querySelector. Shared by set-scripts' WRITE-time dead-#id gate AND
    // apply-change's DELETE-time orphan-JS surface, so the two never drift on how
    // JS is parsed.
    function referencedIds( code ) {
        const ids = [];
        if ( typeof code !== 'string' || code === '' ) {
return ids;
}
        let m;
        const reGid = /getElementById\(\s*['"]([A-Za-z][\w-]*)['"]\s*\)/g;
        while ( ( m = reGid.exec( code ) ) !== null ) {
ids.push( m[ 1 ] );
}
        const reQs = /querySelector(?:All)?\(\s*(['"])([^'"]*)\1/g;
        while ( ( m = reQs.exec( code ) ) !== null ) {
            // eslint-disable-next-line no-var
            var idm,
reId = /#([A-Za-z][\w-]*)/g;
            while ( ( idm = reId.exec( m[ 2 ] ) ) !== null ) {
ids.push( idm[ 1 ] );
}
        }
        return ids;
    }

    // Every clientId in the live tree (top-level + descendants).
    function allClientIds( sel ) {
        return ( sel && sel.getClientIdsWithDescendants ) ? sel.getClientIdsWithDescendants() : [];
    }

    // `longer` is `shorter` with one character added.
    function oneCharMore( shorter, longer ) {
        let i = 0;
        while ( i < shorter.length && shorter[ i ] === longer[ i ] ) {
            i++;
        }
        return shorter.slice( i ) === longer.slice( i + 1 );
    }
    // The one live clientId a missed id was meant to be: same length and at most
    // two characters apart, or one character dropped or added (a model copying a
    // uuid swaps or drops a character). Two such ids: no guess.
    function nearClientId( sel, id ) {
        const want = String( id || '' );
        let found = '';
        const ids = allClientIds( sel );
        for ( let n = 0; n < ids.length; n++ ) {
            const c = ids[ n ];
            if ( c === want || Math.abs( c.length - want.length ) > 1 ) {
                continue;
            }
            let diff = 0;
            if ( c.length !== want.length ) {
                diff = oneCharMore( c.length < want.length ? c : want, c.length < want.length ? want : c ) ? 1 : 3;
            } else {
                for ( let i = 0; i < c.length && diff <= 2; i++ ) {
                    if ( c[ i ] !== want[ i ] ) {
                        diff++;
                    }
                }
            }
            if ( diff <= 2 ) {
                if ( found ) {
                    return '';
                }
                found = c;
            }
        }
        return found;
    }

    // Blocks (excluding `excludeIds`) whose `className` carries `gsToken` — the
    // reverse `class -> blocks` edge. Answers "editing this gs- class body also
    // restyles N other sections" BEFORE the write.
    function classDependents( sel, gsToken, excludeIds ) {
        const out = [];
        if ( ! sel || ! gsToken || ! sel.getBlockAttributes ) {
return out;
}
        const skip = Object.create( null );
        ( excludeIds || [] ).forEach( function ( id ) {
 skip[ id ] = true;
} );
        allClientIds( sel ).forEach( function ( cid ) {
            if ( skip[ cid ] ) {
return;
}
            const a = sel.getBlockAttributes( cid );
            const cn = ( a && typeof a.className === 'string' ) ? a.className : '';
            if ( cn.split( /\s+/ ).indexOf( gsToken ) !== -1 ) {
                out.push( { clientId: cid, blockName: sel.getBlockName ? sel.getBlockName( cid ) : null } );
            }
        } );
        return out;
    }

    // Blocks (excluding `excludeIds`) whose `spectraCustomJS` references any of
    // `anchors` (by `#id` / getElementById) — the reverse `anchor -> scripts`
    // edge. Answers "deleting this block orphans the JS on N others" BEFORE the
    // delete (their getElementById(...) would return null and THROW, killing the
    // whole per-block IIFE — not a clean no-op).
    function anchorDependents( sel, anchors, excludeIds ) {
        const out = [];
        if ( ! sel || ! anchors || ! anchors.length || ! sel.getBlockAttributes ) {
return out;
}
        const want = Object.create( null );
        anchors.forEach( function ( x ) {
 if ( x ) {
want[ x ] = true;
}
} );
        const skip = Object.create( null );
        ( excludeIds || [] ).forEach( function ( id ) {
 skip[ id ] = true;
} );
        allClientIds( sel ).forEach( function ( cid ) {
            if ( skip[ cid ] ) {
return;
}
            const a = sel.getBlockAttributes( cid );
            const js = ( a && typeof a.spectraCustomJS === 'string' ) ? a.spectraCustomJS : '';
            if ( ! js ) {
return;
}
            const hits = referencedIds( js ).filter( function ( id ) {
 return want[ id ];
} );
            if ( hits.length ) {
                out.push( { clientId: cid, blockName: sel.getBlockName ? sel.getBlockName( cid ) : null, refs: hits } );
            }
        } );
        return out;
    }

    // ── GBS page-store persist (SSOT) ──────────────────────────────────────────
    // ONE read→merge→write→render→inject path over the per-page GBS store, shared
    // by editor/set-styles (the styling tool) AND editor/apply-change (which uses
    // it to persist a generated section's semantic-token class bodies — the JIT
    // cannot synthesize gs-* class bodies, so without a store write the section
    // renders unstyled). `apiFetch` is injected by the caller (its own wp.apiFetch
    // wrapper); NS is the GBS route root.
    const GBS_NS = '/spectra-blocks/v1/global-styles';

    // `mediaQuery` / `containerQuery` hold a whole bucket map per query, merged
    // the same way, so one section's rules under a query keep every other's.
    const NESTED_BUCKETS = [ 'mediaQuery', 'containerQuery' ];

    // Deep-merge one incoming schema-v1 payload onto an existing one, bucket by
    // bucket, then key by key (null value = delete). Never full-replaces —
    // importer chrome / other sections' classes in untouched buckets survive.
    function mergePayload( existing, incoming ) {
        const out = mergeBuckets( existing, incoming );
        out.v = '1';
        return out;
    }

    function mergeBuckets( existing, incoming ) {
        const out = Object.assign( {}, existing || {} );
        Object.keys( incoming || {} ).forEach( function ( bucket ) {
            if ( bucket === 'v' ) {
                return;
            }
            const inc = incoming[ bucket ];
            if ( inc === null ) {
                delete out[ bucket ];
                return;
            }
            if ( Array.isArray( inc ) ) {
                out[ bucket ] = inc.slice();
                return;
            }
            if ( typeof inc !== 'object' ) {
                return;
            }
            const base = ( out[ bucket ] && typeof out[ bucket ] === 'object' && ! Array.isArray( out[ bucket ] ) )
                ? Object.assign( {}, out[ bucket ] )
                : {};
            const nested = NESTED_BUCKETS.indexOf( bucket ) !== -1;
            Object.keys( inc ).forEach( function ( key ) {
                if ( inc[ key ] === null ) {
                    delete base[ key ];
                } else if ( nested && inc[ key ] && typeof inc[ key ] === 'object' && ! Array.isArray( inc[ key ] ) ) {
                    base[ key ] = mergeBuckets( base[ key ], inc[ key ] );
                } else {
                    base[ key ] = inc[ key ];
                }
            } );
            out[ bucket ] = base;
        } );
        return out;
    }

    // ── A className write keeps the block's design ───────────────────────────
    // A block's className holds its design (`gs-*` identity, the design library's
    // classes such as `card` / `card--dark` / `card__title`, the converter's
    // `spectra-no-*` markers) beside the utilities the model writes. A write
    // replaces only the utilities. Spectra's JIT is the one judge of a utility:
    // a token it compiles is one. A variant or bracket token is utility grammar,
    // and WordPress's own `has-*` / `is-*` classes are the model's to set. A plain
    // name is asked of the JIT once a page and remembered; while one of the
    // block's classes is unanswered, a write keeps only its `gs-` identity.
    const PLAIN_TOKEN = /^-?[A-Za-z_][\w-]*$/;
    const tokenIsUtility = Object.create( null );
    const tokenAsked = Object.create( null );
    function classTokens( s ) {
        return String( ( s === null || s === undefined ) ? '' : s ).trim().split( /\s+/ ).filter( Boolean );
    }
    // `group` / `peer` compile to nothing of their own, yet are the markers
    // `group-hover:` / `peer-*` utilities need: utilities, never asked.
    function askable( tok ) {
        return tok.indexOf( 'gs-' ) !== 0 && PLAIN_TOKEN.test( tok ) && ! /^(has|is)-/.test( tok ) && ! /^(group|peer)$/.test( tok );
    }
    function isUtilityToken( tok ) {
        if ( tok.indexOf( 'gs-' ) === 0 ) {
            return false;
        }
        return askable( tok ) ? tokenIsUtility[ tok ] === true : true;
    }
    // A JIT answer for these tokens: each plain one with a rule is a utility.
    // An answer that compiled none of them (a failed or empty JIT) teaches nothing.
    function learnFromCss( tokens, css ) {
        const asked = tokens.filter( askable );
        const compiled = asked.map( function ( tok ) {
            return new RegExp( '\\.' + tok.replace( /-/g, '\\-' ) + '(?![\\w-])' ).test( String( css || '' ) );
        } );
        if ( compiled.indexOf( true ) === -1 ) {
            return;
        }
        asked.forEach( function ( tok, i ) {
            tokenIsUtility[ tok ] = compiled[ i ];
        } );
    }
    // Learn which plain tokens of these classNames are utilities. Returns a
    // promise while an answer is outstanding, else null (nothing to wait for).
    function learnClassTokens( classNames ) {
        const ask = [];
        const waits = [];
        classNames.forEach( function ( cn ) {
            classTokens( cn ).forEach( function ( tok ) {
                if ( ! askable( tok ) || tok in tokenIsUtility ) {
                    return;
                }
                if ( tokenAsked[ tok ] ) {
                    waits.push( tokenAsked[ tok ] );
                } else if ( ask.indexOf( tok ) === -1 ) {
                    ask.push( tok );
                }
            } );
        } );
        const apiFetch = typeof window !== 'undefined' && window.wp && window.wp.apiFetch;
        if ( ask.length && typeof apiFetch === 'function' ) {
            // `flex` always compiles: its rule proves an answer that compiled
            // none of the block's classes is a real one. One token an entry: the
            // route cuts an entry at 500 characters and reads at most 500 entries.
            for ( let i = 0; i < ask.length; i += 499 ) {
                waits.push( askJit( apiFetch, [ 'flex' ].concat( ask.slice( i, i + 499 ) ) ) );
            }
        }
        return waits.length ? Promise.all( waits ) : null;
    }
    // How long a write waits for the JIT to answer for its block's classes.
    const LEARN_WAIT_MS = 1500;
    // One JIT request. An answer that has not come by LEARN_WAIT_MS stops holding
    // its tokens, so a later write asks again instead of waiting on it.
    function askJit( apiFetch, sent ) {
        let cap = null;
        function release() {
            clearTimeout( cap );
            sent.forEach( function ( tok ) {
                if ( tokenAsked[ tok ] === p ) {
                    delete tokenAsked[ tok ];
                }
            } );
        }
        const p = Promise.resolve( apiFetch( {
            path: '/spectra-blocks/v1/global-styles/jit-compile',
            method: 'POST',
            data: { class_strings: sent },
        } ) ).then( function ( res ) {
            if ( res && typeof res.css === 'string' ) {
                learnFromCss( sent, res.css );
            }
        }, function () {} ).then( release );
        cap = setTimeout( release, LEARN_WAIT_MS );
        sent.slice( 1 ).forEach( function ( tok ) {
            tokenAsked[ tok ] = p;
        } );
        return p;
    }
    // The className a write lands: the block's design tokens, then the write's
    // utilities. A design class the block lacks is not the write's to add (a
    // `card--tint` beside the block's `card--dark` would fight it): it goes to
    // `ignored`. A `gs-` is never the model's to stamp.
    function keepDesignClasses( current, incoming, ignored ) {
        const seen = Object.create( null );
        const own = classTokens( current );
        // A block class the JIT has not answered for may be a utility the write
        // replaces: keep only its `gs-` identity, as before the JIT was asked.
        const unanswered = own.some( function ( t ) {
            return askable( t ) && ! ( t in tokenIsUtility );
        } );
        return own.filter( function ( t ) {
            return unanswered ? t.indexOf( 'gs-' ) === 0 : ! isUtilityToken( t );
        } ).concat( classTokens( incoming ).filter( function ( t ) {
            if ( t.indexOf( 'gs-' ) === 0 ) {
                return false;
            }
            if ( tokenIsUtility[ t ] === false && own.indexOf( t ) === -1 ) {
                if ( ignored ) {
                    ignored.push( t );
                }
                return false;
            }
            return true;
        } ) ).filter( function ( t ) {
            if ( seen[ t ] ) {
                return false;
            }
            seen[ t ] = true;
            return true;
        } ).join( ' ' );
    }

    // A gradient layer that paints nothing (Spectra gives blocks these).
    const TRANSPARENT_LAYER = /linear-gradient\(rgba\(0, 0, 0, 0\), rgba\(0, 0, 0, 0\)\)/g;

    // A style read mid-transition is a colour between old and new (a button's
    // `transition: color` read the old ink 120ms after a write): jump every
    // running transition on the read element, inside it and on the ancestors its
    // ground is read from to its end first, and no other: a read leaves the rest
    // of the canvas animating. Keyframe animations are left alone.
    function endTransitions( el ) {
        if ( ! el || typeof el.getAnimations !== 'function' ) {
            return;
        }
        let running = el.getAnimations( { subtree: true } );
        for ( let p = el.parentElement; p; p = p.parentElement ) {
            running = running.concat( p.getAnimations() );
        }
        running.forEach( function ( a ) {
            if ( typeof a.transitionProperty === 'string' ) {
                a.finish();
            }
        } );
    }

    // What a block renders: the few properties the model cannot see in its
    // classes. A fill painted as an image (`bg-[linear-gradient(C,C)]`, the
    // library's tints) covers the background colour, so it rides along.
    function paintOf( el, win ) {
        try {
            if ( ! el ) {
                return null;
            }
            endTransitions( el );
            const cs = win.getComputedStyle( el );
            const out = {
                fontSize: cs.fontSize,
                color: cs.color,
                backgroundColor: cs.backgroundColor,
                padding: cs.padding,
                fontWeight: cs.fontWeight,
                display: cs.display,
            };
            const img = ( cs.backgroundImage || 'none' ).replace( TRANSPARENT_LAYER, '' ).replace( /^[,\s]+|[,\s]+$/g, '' ).replace( /\)\s*,\s*,\s*/g, '), ' );
            if ( img !== '' && img !== 'none' ) {
                out.backgroundImage = img.slice( 0, 200 );
            }
            // Italic, case, lines and corners ride along only when set, so a row stays small.
            if ( cs.fontStyle && cs.fontStyle !== 'normal' ) {
                out.fontStyle = cs.fontStyle;
            }
            if ( cs.textTransform && cs.textTransform !== 'none' ) {
                out.textTransform = cs.textTransform;
            }
            if ( cs.textDecorationLine && cs.textDecorationLine !== 'none' ) {
                out.textDecorationLine = cs.textDecorationLine;
            }
            if ( cs.borderRadius && cs.borderRadius !== '0px' ) {
                out.borderRadius = cs.borderRadius;
            }
            return out;
        } catch ( e ) {
            return null;
        }
    }

    // ── Text that no longer reads on its block's fill ─────────────────────────
    // Any CSS colour (rgb, oklab, color-mix) as sRGB 0-255 + alpha 0-1, read back
    // from a 1×1 canvas; null where there is no canvas (tests).
    let colourCtx;
    function rgbaOf( css ) {
        try {
            colourCtx = colourCtx || document.createElement( 'canvas' ).getContext( '2d', { willReadFrequently: true } );
            if ( ! colourCtx ) {
                return null;
            }
            colourCtx.clearRect( 0, 0, 1, 1 );
            // A value the canvas cannot parse leaves fillStyle as it was: set it
            // over two different colours, and a real one reads the same both times.
            colourCtx.fillStyle = '#000';
            colourCtx.fillStyle = css;
            const parsed = colourCtx.fillStyle;
            colourCtx.fillStyle = '#fff';
            colourCtx.fillStyle = css;
            if ( colourCtx.fillStyle !== parsed ) {
                return null;
            }
            colourCtx.fillRect( 0, 0, 1, 1 );
            const d = colourCtx.getImageData( 0, 0, 1, 1 ).data;
            return [ d[ 0 ], d[ 1 ], d[ 2 ], d[ 3 ] / 255 ];
        } catch ( e ) {
            return null;
        }
    }
    function luminance( c ) {
        const ch = c.slice( 0, 3 ).map( function ( v ) {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow( ( v + 0.055 ) / 1.055, 2.4 );
        } );
        return ( 0.2126 * ch[ 0 ] ) + ( 0.7152 * ch[ 1 ] ) + ( 0.0722 * ch[ 2 ] );
    }
    // The flat colours an element paints, top layer first: each image layer a
    // one-colour gradient (`linear-gradient(C,C)`, the library's fills and
    // tints), then the background colour. Null when a layer is a picture or a
    // blend of colours: what the text sits on cannot be judged.
    function layersOf( cs ) {
        const img = cs.backgroundImage || 'none';
        const out = [];
        const layers = img === 'none' ? [] : img.split( /,(?![^()]*(?:\([^()]*\)[^()]*)*\))/ );
        for ( let i = 0; i < layers.length; i++ ) {
            const top = layers[ i ].trim().match( /^linear-gradient\(([^()]*(?:\([^()]*\)[^()]*)*)\)$/ );
            if ( ! top ) {
                return null;
            }
            // Colour stops only: a direction (`90deg`, `to right`) is none, and a
            // stop's one or two positions are dropped.
            const stops = top[ 1 ].split( /,(?![^()]*\))/ ).map( function ( x ) {
                return x.trim().replace( /(\s+-?[\d.]+(%|px)?)+$/, '' );
            } ).filter( function ( x ) {
                return ! /^(to\s|-?[\d.]+(deg|rad|grad|turn)$)/.test( x );
            } );
            const first = rgbaOf( stops[ 0 ] );
            const last = rgbaOf( stops[ stops.length - 1 ] );
            if ( ! first || ! last || first.join() !== last.join() ) {
                return null;
            }
            out.push( first );
        }
        const bg = rgbaOf( cs.backgroundColor );
        if ( bg ) {
            out.push( bg );
        }
        return out;
    }
    // The colour text at this element sits on: every flat layer from it upward,
    // a see-through tint laid over what is behind it, down to the first opaque
    // one (the bare canvas reads as white, the browser's default). Null when a
    // layer on the way is a picture or a blend (not judged).
    function groundOf( n, win ) {
        const stack = [];
        const box = n.getBoundingClientRect();
        for ( let p = n, from = null; p; from = p, p = p.parentElement ) {
            if ( paintsUnder( p, from, box, win ) ) {
                return null;
            }
            const layers = layersOf( win.getComputedStyle( p ) );
            if ( ! layers ) {
                return null;
            }
            for ( let i = 0; i < layers.length; i++ ) {
                stack.push( layers[ i ] );
                if ( layers[ i ][ 3 ] === 1 ) {
                    return blend( stack );
                }
            }
        }
        stack.push( [ 255, 255, 255, 1 ] );
        return blend( stack );
    }
    // What an element paints under its children besides its own background: a
    // positioned child over the text's box that paints (a cover's image or
    // overlay, a background video; never the editor's own empty layers) or a
    // filled ::before / ::after spread over it. Text over it cannot be judged.
    function paintsUnder( p, from, box, win ) {
        for ( let c = p.firstElementChild; c; c = c.nextElementSibling ) {
            if ( c !== from && /^(absolute|fixed)$/.test( win.getComputedStyle( c ).position || '' ) &&
                overlaps( c.getBoundingClientRect(), box ) &&
                ( /^(IMG|VIDEO|PICTURE|CANVAS)$/.test( c.tagName ) || c.querySelector( 'img,video,picture,canvas' ) || filled( win.getComputedStyle( c ) ) ) ) {
                return true;
            }
        }
        // A pseudo counts where it spreads over its element (an overlay), not
        // where it is a mark beside the text (an eyebrow's dot).
        const own = p.getBoundingClientRect();
        return [ '::before', '::after' ].some( function ( pseudo ) {
            const cs = win.getComputedStyle( p, pseudo );
            return !! cs && typeof cs.content === 'string' && ! /^(|none|normal)$/.test( cs.content ) &&
                parseFloat( cs.width ) >= own.width / 2 && parseFloat( cs.height ) >= own.height / 2 && filled( cs );
        } );
    }
    // A fill that shows: a picture or blend, or a colour with any opacity.
    function filled( cs ) {
        const layers = layersOf( cs );
        return layers === null || layers.some( function ( l ) {
            return l[ 3 ] > 0;
        } );
    }
    function overlaps( a, b ) {
        return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    }
    // Top-first layers laid over each other, the last opaque.
    function blend( stack ) {
        return stack.reduceRight( function ( under, l ) {
            return [ 0, 1, 2 ].map( function ( k ) {
                return ( l[ k ] * l[ 3 ] ) + ( under[ k ] * ( 1 - l[ 3 ] ) );
            } ).concat( 1 );
        } );
    }
    // Contrast of the text an element paints, in its own ink on its own ground;
    // null where the ground is a picture or a blend (not judged).
    function contrastAt( host, win ) {
        const ground = groundOf( host, win );
        const ink = ground ? rgbaOf( win.getComputedStyle( host ).color ) : null;
        if ( ! ink ) {
            return null;
        }
        const seen = [ 0, 1, 2 ].map( function ( k ) {
            return ( ink[ k ] * ink[ 3 ] ) + ( ground[ k ] * ( 1 - ink[ 3 ] ) );
        } );
        const l1 = luminance( seen );
        const l2 = luminance( ground );
        return ( Math.max( l1, l2 ) + 0.05 ) / ( Math.min( l1, l2 ) + 0.05 );
    }
    // The text blocks in this block's subtree (itself included) whose text reads
    // below 3:1 on the ground each actually sits on. Each run of text is judged
    // at the element that paints it (a button's inner link, a coloured span): its
    // own ink on its own fill, else the nearest one behind it. Whatever changed
    // — a fill, a text colour, a block moved or added — the text is judged where
    // it now is.
    function unreadableTextOn( el, win, max ) {
        try {
            if ( ! el ) {
                return [];
            }
            endTransitions( el );
            const out = [];
            const nodes = [ el ].concat( Array.prototype.slice.call( el.querySelectorAll( '[data-block]' ) ) );
            for ( let i = 0; i < nodes.length && out.length < max; i++ ) {
                const n = nodes[ i ];
                // The text a reader sees: hidden editor UI (a drop zone) is not.
                const text = ( typeof n.innerText === 'string' ? n.innerText : n.textContent || '' ).trim();
                if ( n.querySelector( '[data-block]' ) || ! text ) {
                    continue;
                }
                let worst = null;
                const judged = [];
                const walker = n.ownerDocument.createTreeWalker( n, 4 /* NodeFilter.SHOW_TEXT */ );
                for ( let t = walker.nextNode(); t; t = walker.nextNode() ) {
                    const host = t.parentElement;
                    if ( ! host || ! t.nodeValue.trim() || judged.indexOf( host ) !== -1 || ! shownIn( host, n, win ) ) {
                        continue;
                    }
                    judged.push( host );
                    const ratio = contrastAt( host, win );
                    if ( ratio !== null && ( worst === null || ratio < worst ) ) {
                        worst = ratio;
                    }
                }
                if ( worst !== null && worst < 3 ) {
                    out.push( {
                        clientId: n.getAttribute( 'data-block' ),
                        text: text.slice( 0, 40 ),
                        contrast: Math.round( worst * 10 ) / 10,
                    } );
                }
            }
            return out;
        } catch ( e ) {
            return [];
        }
    }
    // Text a reader can see: not inside a style or script, nor under an element
    // between it and its block that is not displayed or is invisible.
    function shownIn( host, block, win ) {
        for ( let p = host; p; p = p.parentElement ) {
            if ( /^(STYLE|SCRIPT|NOSCRIPT|TEMPLATE)$/.test( p.tagName ) ) {
                return false;
            }
            const cs = win.getComputedStyle( p );
            if ( cs.display === 'none' || ( p === host && cs.visibility === 'hidden' ) ) {
                return false;
            }
            if ( p === block ) {
                return true;
            }
        }
        return true;
    }

    // The block-editor canvas runs in an iframe; styles must be injected THERE.
    function canvasDoc() {
        const ifr = document.querySelector( 'iframe[name="editor-canvas"]' );
        return ifr && ifr.contentDocument ? ifr.contentDocument : document;
    }
    function injectCss( elementId, css ) {
        const doc = canvasDoc();
        let el = doc.getElementById( elementId );
        if ( ! el ) {
            el = doc.createElement( 'style' );
            el.id = elementId;
            ( doc.head || doc.documentElement ).appendChild( el );
        }
        el.textContent = css || '';
    }

    // Tag a REST failure with which of the three GBS steps it came from so a
    // caller can label the outcome granularly. `step` is 'read' | 'write' |
    // 'render' — a render failure means the data WAS saved, only the live paint
    // failed (recoverable by reload), which is a different remediation than a
    // read/write failure where nothing persisted. The message is preserved.
    function taggedGbsError( step, e ) {
        const err = e instanceof Error ? e : new Error( String( e && e.message ? e.message : e ) );
        err.gbsStep = step;
        return err;
    }

    // Read-modify-write the per-page GBS store through the SSOT /save route (the
    // same endpoint the importer uses) then render + inject the merged CSS so it
    // paints live. Returns the merged payload; throws on any REST failure (tagged
    // with `gbsStep`) so the caller can decide whether to surface or swallow it
    // and, if surfacing, which step failed.
    async function persistPageGbs( apiFetch, incoming, postId ) {
        let existing;
        try {
            existing = await apiFetch( { path: GBS_NS + '/save?scope=page&post_id=' + postId } )
                .then( function ( g ) {
                    return ( g && g.payload && typeof g.payload === 'object' ) ? g.payload : {};
                } );
        } catch ( e ) {
            throw taggedGbsError( 'read', e );
        }
        const merged = mergePayload( existing, incoming );
        try {
            await apiFetch( {
                path: GBS_NS + '/save',
                method: 'POST',
                data: { scope: 'page', post_id: postId, payload: merged, replace: true },
            } );
        } catch ( e ) {
            throw taggedGbsError( 'write', e );
        }
        try {
            const r = await apiFetch( {
                path: GBS_NS + '/render',
                method: 'POST',
                data: { payload: merged, post_id: postId, scope: 'page' },
            } );
            injectCss( 'spectra-gen-custom-css-' + postId + '-inline-css', r && r.css );
        } catch ( e ) {
            throw taggedGbsError( 'render', e );
        }
        return merged;
    }

    // ── Deferred section-GBS persistence (persist on SAVE, never before) ─────────
    // A generate_section insert carries custom `gs-` class BODIES — semantic-token
    // CSS (var(--primary)/…) the JIT can't compile as utilities, so it can't ride
    // the block className the way per-block styling now does. We must NOT write it
    // to the DB immediately: that persists before the user Saves, breaking the
    // "nothing hits the DB until Save" contract (and orphaning CSS if they discard).
    // Instead: RENDER + inject it for a live PREVIEW now (a pure compile — NO /save,
    // no DB write), ACCUMULATE the payload, and FLUSH it to the GBS store only when
    // the editor completes a real Save. Never Saved → never persisted.

    // Preview-only: compile the payload via the SSOT renderer and inject it into the
    // canvas. NO /save — this never touches the DB. (The saved-meta render replaces
    // this element on the next reload.)
    async function previewSectionGbs( apiFetch, incoming, postId ) {
        const r = await apiFetch( {
            path: GBS_NS + '/render',
            method: 'POST',
            data: { payload: incoming, post_id: postId, scope: 'page' },
        } );
        injectCss( 'zipwp-gbs-pending-section-' + postId, r && r.css );
    }

    // Remove the pending-section preview <style> for a post — after Save flushes,
    // the persisted-meta render (spectra-gen-custom-css-<postId>) paints the
    // section, so the preview element is stale duplicate CSS.
    function removePendingSectionStyle( postId ) {
        const el = canvasDoc().getElementById( 'zipwp-gbs-pending-section-' + postId );
        if ( el && el.parentNode ) {
            el.parentNode.removeChild( el );
        }
    }

    // Build a deferred saver. Deps are injectable (apiFetch, editorStore, subscribe,
    // persist, preview, merge) so the accumulate → flush-on-save logic is testable
    // without a live wp.data. `queue(incoming, postId)` merges the payload into the
    // pending set (per post), paints the preview, and arms a ONE-TIME subscription
    // that flushes every pending payload through the real persist the first time a
    // NON-autosave Save completes successfully.
    function createSectionGbsSaver( deps ) {
        const apiFetch = deps.apiFetch;
        const editorStore = deps.editorStore; // () => core/editor select, or the select object
        const subscribe = deps.subscribe; // (cb) => unsubscribe
        const persist = deps.persist || persistPageGbs;
        const preview = deps.preview || previewSectionGbs;
        const removePreview = deps.removePreview || removePendingSectionStyle;
        const merge = deps.merge || mergePayload;
        const pending = {}; // postId -> merged payload
        let armed = false;
        let wasSaving = false;

        function resolveStore() {
            return typeof editorStore === 'function' ? editorStore() : editorStore;
        }
        function flush() {
            Object.keys( pending ).forEach( function ( postId ) {
                const payload = pending[ postId ];
                // Optimistically clear so a second Save with nothing new is a no-op…
                delete pending[ postId ];
                Promise.resolve( persist( apiFetch, payload, Number( postId ) ) ).then( function () {
                    // …persisted: the saved-meta render now owns the paint, so drop
                    // the stale preview <style> — but ONLY if nothing was re-queued
                    // for this post while the persist was in flight. A queue() during
                    // the flush re-creates the shared per-post preview element for a
                    // section that hasn't persisted yet; removing it here would leave
                    // that section unstyled until the next Save.
                    if ( ! pending[ postId ] ) {
                        removePreview( Number( postId ) );
                    }
                } ).catch( function ( e ) {
                    // A 'render'-tagged rejection means the /save DB write SUCCEEDED
                    // and only the live paint failed (recoverable by reload). The
                    // payload IS persisted, so treat it like success: drop the stale
                    // preview and do NOT re-queue (re-queuing would rewrite an
                    // already-saved body and, via the merge below, could clobber a
                    // newer queued edit).
                    if ( e && e.gbsStep === 'render' ) {
                        if ( ! pending[ postId ] ) {
                            removePreview( Number( postId ) );
                        }
                        return;
                    }
                    // A genuine not-persisted failure (read/write): re-queue so the
                    // NEXT Save retries — a transient REST error must not permanently
                    // lose the section's styling. `payload` is the OLDER failed batch,
                    // so merge it UNDER anything queued since (2nd arg wins per key)
                    // to keep a newer regenerate from being clobbered by the stale body.
                    pending[ postId ] = merge( payload, pending[ postId ] || {} );
                    // eslint-disable-next-line no-console -- developer signal; retried on the next Save
                    console.warn( '[ZIP AI] deferred section-styles flush failed on Save (will retry next Save)', e );
                } );
            } );
        }
        function onStoreChange() {
            const sel = resolveStore();
            if ( ! sel || typeof sel.isSavingPost !== 'function' ) {
                return;
            }
            // A real (non-autosave) save in flight.
            const saving = sel.isSavingPost() &&
                ! ( typeof sel.isAutosavingPost === 'function' && sel.isAutosavingPost() );
            // Transition saving → finished: flush IF the save succeeded (degrade-open
            // when the selector is absent — a completed save with no failure signal).
            if ( wasSaving && ! saving ) {
                const succeeded = typeof sel.didPostSaveRequestSucceed === 'function'
                    ? sel.didPostSaveRequestSucceed()
                    : true;
                if ( succeeded ) {
                    flush();
                }
            }
            wasSaving = saving;
        }
        function arm() {
            if ( armed ) {
                return;
            }
            armed = true;
            if ( typeof subscribe === 'function' ) {
                subscribe( onStoreChange );
            }
        }
        return {
            queue ( incoming, postId ) {
                if ( ! incoming || ! postId ) {
                    return Promise.resolve();
                }
                pending[ postId ] = merge( pending[ postId ] || {}, incoming );
                arm();
                // Preview the MERGED payload (not just this section) so a second
                // generate_section doesn't overwrite the single per-post preview
                // <style> with only its own CSS — earlier sections would go unstyled
                // until Save otherwise.
                return Promise.resolve( preview( apiFetch, pending[ postId ], postId ) ).catch( function () {} );
            },
            // Test seams — the pending set + the store-change handler.
            _pending: pending,
            _onStoreChange: onStoreChange,
        };
    }

    // Lazily-built browser singleton (ONE subscription per editor session), wired to
    // the live wp.data core/editor store. `queueSectionGbsForSave` is what the
    // apply-change section path calls.
    let _sectionGbsSaver = null;
    function sectionGbsSaver( apiFetch ) {
        if ( ! _sectionGbsSaver ) {
            _sectionGbsSaver = createSectionGbsSaver( {
                apiFetch,
                editorStore: editorSelect,
                subscribe ( cb ) {
                    return ( typeof window !== 'undefined' && window.wp && window.wp.data && window.wp.data.subscribe )
                        ? window.wp.data.subscribe( cb )
                        : function () {};
                },
            } );
        }
        return _sectionGbsSaver;
    }
    function queueSectionGbsForSave( apiFetch, incoming, postId ) {
        return sectionGbsSaver( apiFetch ).queue( incoming, postId );
    }

    if ( typeof window !== 'undefined' ) {
        window.zipwpEditorShared = window.zipwpEditorShared || {};
        window.zipwpEditorShared.mergePayload = mergePayload;
        window.zipwpEditorShared.canvasDoc = canvasDoc;
        window.zipwpEditorShared.injectCss = injectCss;
        window.zipwpEditorShared.persistPageGbs = persistPageGbs;
        window.zipwpEditorShared.previewSectionGbs = previewSectionGbs;
        window.zipwpEditorShared.createSectionGbsSaver = createSectionGbsSaver;
        window.zipwpEditorShared.queueSectionGbsForSave = queueSectionGbsForSave;
        window.zipwpEditorShared.currentPostId = currentPostId;
        window.zipwpEditorShared.postIdRefusal = postIdRefusal;
        window.zipwpEditorShared.editorSelect = editorSelect;
        window.zipwpEditorShared.editorDispatch = editorDispatch;
        window.zipwpEditorShared.currentMeta = currentMeta;
        window.zipwpEditorShared.blockEditorSelect = blockEditorSelect;
        window.zipwpEditorShared.blockEditorDispatch = blockEditorDispatch;
        window.zipwpEditorShared.rootClientId = rootClientId;
        window.zipwpEditorShared.isAiEditable = isAiEditable;
        window.zipwpEditorShared.isAiInsertableRoot = isAiInsertableRoot;
        window.zipwpEditorShared.aiLockCause = aiLockCause;
        window.zipwpEditorShared.insertLockCause = insertLockCause;
        window.zipwpEditorShared.bannedVisualAttrs = bannedVisualAttrs;
        window.zipwpEditorShared.isBannedVisualAttr = isBannedVisualAttr;
        window.zipwpEditorShared.styleSettingsOf = styleSettingsOf;
        window.zipwpEditorShared.isJsCapable = isJsCapable;
        window.zipwpEditorShared.referencedIds = referencedIds;
        window.zipwpEditorShared.classDependents = classDependents;
        window.zipwpEditorShared.anchorDependents = anchorDependents;
        window.zipwpEditorShared.learnClassTokens = learnClassTokens;
        window.zipwpEditorShared.LEARN_WAIT_MS = LEARN_WAIT_MS;
        window.zipwpEditorShared.keepDesignClasses = keepDesignClasses;
        window.zipwpEditorShared.paintOf = paintOf;
        window.zipwpEditorShared.learnFromCss = learnFromCss;
        window.zipwpEditorShared.unreadableTextOn = unreadableTextOn;
        window.zipwpEditorShared.nearClientId = nearClientId;
    }
    if ( typeof module !== 'undefined' && module.exports ) {
        module.exports = {
            mergePayload,
            canvasDoc,
            injectCss,
            persistPageGbs,
            previewSectionGbs,
            createSectionGbsSaver,
            queueSectionGbsForSave,
            currentPostId,
            postIdRefusal,
            editorSelect,
            editorDispatch,
            currentMeta,
            blockEditorSelect,
            blockEditorDispatch,
            isJsCapable,
            referencedIds,
            classDependents,
            anchorDependents,
            rootClientId,
            isAiEditable,
            isAiInsertableRoot,
            aiLockCause,
            insertLockCause,
            bannedVisualAttrs,
            isBannedVisualAttr,
            styleSettingsOf,
            learnClassTokens,
            LEARN_WAIT_MS,
            keepDesignClasses,
            isUtilityToken,
            paintOf,
            learnFromCss,
            unreadableTextOn,
            groundOf,
            nearClientId,
        };
    }
}() );
