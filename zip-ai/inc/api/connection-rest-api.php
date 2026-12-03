<?php
/**
 * Connection REST API — what the Connection screen needs to show the hosted
 * ZIP AI MCP address an AI client connects to, and this site's address.
 *
 * Cookie/nonce authenticated and `manage_options` only: it is for a logged-in
 * administrator in wp-admin.
 *
 * @since 0.0.8
 * @package zip-ai
 */

namespace ZipAI\MCP\Classes\Api;

use ZipAI\MCP\Classes\Core\Response;

defined( 'ABSPATH' ) || exit;

/**
 * Registers the Connection screen's REST route.
 */
class Connection_REST_API {

	/**
	 * Hook route registration.
	 *
	 * @return void
	 */
	public function __construct() {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	/**
	 * Register the route.
	 *
	 * @return void
	 */
	public function register_routes() {
		register_rest_route(
			'zip-ai/v1',
			'/connection',
			array(
				'methods'             => 'GET',
				'callback'            => array( $this, 'get_connection' ),
				'permission_callback' => array( $this, 'check_permission' ),
			)
		);
	}

	/**
	 * Administrators only.
	 *
	 * @return bool
	 */
	public function check_permission() {
		return current_user_can( 'manage_options' );
	}

	/**
	 * What the Connection screen renders: the hosted MCP address and this site.
	 *
	 * @return \WP_REST_Response
	 */
	public function get_connection() {
		return rest_ensure_response(
			Response::success(
				'',
				array(
					'site_host'  => (string) wp_parse_url( home_url(), PHP_URL_HOST ),
					'site_url'   => home_url(),
					'hosted_url' => (string) ZIPAI_MCP_HOSTED_URL,
				)
			)
		);
	}
}
