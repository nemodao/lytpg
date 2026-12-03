// Sets data-theme and data-mode before first paint. Follows the device setting; ?theme=dark|light overrides it.
// Loyalty has light and dark on the brand colours only: no Premium (gold) theme. The app's `isPremium` is not read and
// data-premium is never set (the user, 3 Dec 2026).
(function () {
  var params = new URLSearchParams(location.search);
  var forced = params.get('theme');
  var media = window.matchMedia('(prefers-color-scheme: dark)');
  function apply() {
    var theme = forced === 'dark' || forced === 'light' ? forced : (media.matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-mode', theme); // the R3 tokens (tokens/hsb-tokens.css) read data-mode
  }
  apply();
  media.addEventListener('change', apply);
})();
