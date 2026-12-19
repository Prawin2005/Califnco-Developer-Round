module.exports = {
  preset: '@react-native/jest-preset',
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|@react-native-firebase|react-native-screens|react-native-safe-area-context|react-native-webview|react-native-razorpay)/)',
  ],
};
