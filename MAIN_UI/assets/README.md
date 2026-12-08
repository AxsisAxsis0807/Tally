# MAIN_UI/assets

Shared static assets.

The shared icons are inline SVG in `../core/icons.js` (single stroke style,
`currentColor`) so the whole UI stays usable when the folder is copied without
a bundler. Put any future shared image files here and reference them with a
path resolved from `import.meta.url`.
