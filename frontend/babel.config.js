module.exports = function (api) {
  api.cache(true);
  return {
    // Absolute path: Expo Metro's moduleMapper cannot resolve the string "babel-preset-expo"
    presets: [require.resolve("babel-preset-expo")],
  };
};
