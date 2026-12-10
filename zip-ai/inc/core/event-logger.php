<?php
/**
 * Event Logger - Central audit trail for MCP actions
 *
 * @package zip-ai
 */

namespace ZipAI\MCP\Classes\Core;

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class Event_Logger
 */
class Event_Logger {

	/** Longest string an entry keeps. */
	const MAX_STRING = 500;

	/** Most items an entry keeps of one list. */
	const MAX_ITEMS = 20;

	/** Largest stored log read back; a bigger one is from before entries were bounded. */
	const MAX_OPTION_BYTES = 2 * MB_IN_BYTES;

	/**
	 * Log an event to the audit trail.
	 *
	 * @param string              $tool_id     The name/id of the tool executed.
	 * @param array<string,mixed> $input       The input arguments.
	 * @param array<string,mixed> $output      The execution result.
	 * @param array<string,mixed> $performance Performance metrics (time, memory).
	 * @return void
	 */
	public static function log( $tool_id, $input, $output, $performance = array() ) {
		// In a real scenario, this might log to a custom DB table.
		// For the prototype, we use an option-based circular buffer.
		global $wpdb;
		/**
		 * WordPress database access layer.
		 *
		 * @var \wpdb $wpdb
		 */
		// Sized once, before it is first read: a log from before entries were bounded can be
		// too big to load. The flag is autoloaded, so every later call reads it for free.
		if ( ! get_option( 'zip_ai_audit_log_sized' ) ) {
			$stored = (int) $wpdb->get_var( $wpdb->prepare( 'SELECT LENGTH(option_value) FROM %i WHERE option_name = %s', $wpdb->options, 'zip_ai_audit_log' ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- the size must come from the row, never the loaded value.
			if ( $stored > self::MAX_OPTION_BYTES ) {
				delete_option( 'zip_ai_audit_log' );
			}
			update_option( 'zip_ai_audit_log_sized', 1, true );
		}
		$logs = get_option( 'zip_ai_audit_log', array() );
		if ( ! is_array( $logs ) ) {
			$logs = array();
		}

		$new_entry = array(
			'timestamp'   => current_time( 'mysql' ),
			'user_id'     => get_current_user_id(),
			'tool_id'     => $tool_id,
			'input'       => self::sanitize_data( $input ),
			'output'      => self::sanitize_data( $output ),
			'performance' => $performance,
			'success'     => ! empty( $output['success'] ),
		);

		array_unshift( $logs, $new_entry );

		// Keep only the last 100 entries, each bounded: a raw entry holds whole page bodies and
		// REST responses, and 100 of them grew this option past 14 MB, so its read-modify-write
		// ran out of memory on every ability call. Older unbounded entries are bounded here too.
		$logs = array_map(
			static function ( $entry ) {
				if ( is_array( $entry ) ) {
					$entry['input']  = self::sanitize_data( $entry['input'] ?? null );
					$entry['output'] = self::sanitize_data( $entry['output'] ?? null );
				}
				return $entry;
			},
			array_slice( $logs, 0, 100 )
		);

		update_option( 'zip_ai_audit_log', $logs, false );
	}

	/**
	 * Sanitize sensitive data before logging.
	 *
	 * @param mixed $data Data to sanitize.
	 * @return mixed Sanitized data.
	 */
	private static function sanitize_data( $data ) {
		if ( is_object( $data ) ) {
			// An object (WP_Post, WP_Error, a REST response) is bounded as the data it holds.
			$data = json_decode( (string) wp_json_encode( $data ), true );
		}
		if ( is_string( $data ) && strlen( $data ) > self::MAX_STRING ) {
			// Cut back to a whole UTF-8 character; the cut, its note included, stays under the
			// cap, so bounding an entry again keeps it as is.
			$cut = (string) preg_replace( '/[\xC0-\xFF][\x80-\xBF]*$/', '', substr( $data, 0, self::MAX_STRING - 32 ) );
			return $cut . '…[' . strlen( $data ) . ' bytes]';
		}
		if ( ! is_array( $data ) ) {
			return $data;
		}
		if ( count( $data ) > self::MAX_ITEMS ) {
			$data = array_slice( $data, 0, self::MAX_ITEMS, true );
		}

		$sensitive_keys = array( 'password', 'key', 'token', 'secret' );

		foreach ( $data as $key => &$value ) {
			if ( in_array( strtolower( $key ), $sensitive_keys, true ) ) {
				$value = '********';
			} else {
				$value = self::sanitize_data( $value );
			}
		}

		return $data;
	}
}
