// No settings panel. Prices follow the Steam store in the active webview.
(() => {
  const pluginName = 'com.darkdragon14.steamdb-price';
  const plugins = window.PLUGIN_LIST ??= {};
  plugins[pluginName] = { __millennium_internal_plugin_name_do_not_use_or_change__: pluginName };
  window.MILLENNIUM_BACKEND_IPC?.postMessage(1, { pluginName });
})();
