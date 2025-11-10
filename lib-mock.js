// Empty mock for excluding Node.js native modules from Edge Runtime
// Used by Turbopack resolveAlias to prevent bundling incompatible packages
export default () => {}
