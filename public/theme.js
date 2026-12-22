// Runs before the first paint, so a dark page does not flash white while the app loads.
// A file of its own: the Content-Security-Policy forbids a script written into index.html.
// Keep in step with src/app/theme.tsx, and its two colours with --background in src/styles/app.css.
;(function () {
  var theme = localStorage.getItem('theme')
  var isDark = theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', isDark)
  document.documentElement.style.backgroundColor = isDark ? '#0d0f1b' : '#f5f7fa'
})()
