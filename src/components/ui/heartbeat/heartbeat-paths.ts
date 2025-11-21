/**
 * Shared SVG path data for heartbeat visualizations
 */

export type HeartbeatStatus = 'online' | 'warning' | 'offline' | 'not_installed'

/**
 * Icon mode paths - compact heartbeat pattern for status icons
 * ViewBox: 0 0 70 40
 */
export const iconPaths: Record<HeartbeatStatus, string> = {
  online: 'M0,20 L10,20 L12,10 L14,30 L16,5 L18,20 L28,20 L30,20 L32,10 L34,30 L36,5 L38,20 L48,20 L50,20 L52,10 L54,30 L56,5 L58,20 L70,20',
  warning: 'M0,20 L15,20 L17,12 L19,28 L21,20 L35,20 L50,20 L52,12 L54,28 L56,20 L70,20',
  offline: 'M0,20 L70,20',
  not_installed: 'M0,20 L70,20'
}

/**
 * Divider mode paths - full-width repeating heartbeat pattern for timeline dividers
 * ViewBox: 0 0 400 20
 */
export const dividerPaths: Record<HeartbeatStatus, string> = {
  online: 'M0,10 L35,10 L38,2 L40,18 L42,0 L44,10 L79,10 L82,2 L84,18 L86,0 L88,10 L123,10 L126,2 L128,18 L130,0 L132,10 L167,10 L170,2 L172,18 L174,0 L176,10 L211,10 L214,2 L216,18 L218,0 L220,10 L255,10 L258,2 L260,18 L262,0 L264,10 L299,10 L302,2 L304,18 L306,0 L308,10 L343,10 L346,2 L348,18 L350,0 L352,10 L387,10 L390,2 L392,18 L394,0 L396,10 L400,10',
  warning: 'M0,10 L55,10 L58,4 L60,16 L62,10 L117,10 L120,4 L122,16 L124,10 L179,10 L182,4 L184,16 L186,10 L241,10 L244,4 L246,16 L248,10 L303,10 L306,4 L308,16 L310,10 L365,10 L368,4 L370,16 L372,10 L400,10',
  offline: 'M0,10 L400,10',
  not_installed: 'M0,10 L400,10'
}

/**
 * Status color mappings
 */
export const statusColors: Record<HeartbeatStatus, string> = {
  online: 'text-green-500',
  warning: 'text-yellow-500',
  offline: 'text-neutral-300',
  not_installed: 'text-neutral-200'
}

/**
 * Animation speed per status
 */
export const animationSpeeds: Record<HeartbeatStatus, string> = {
  online: '2s',
  warning: '3s',
  offline: 'none',
  not_installed: 'none'
}
