// EAS supplies the selected environment on the build worker.
module.exports = ({ config }) => {
  if (["production", "preview"].includes(process.env.EAS_BUILD_PROFILE)) {
    const urls = { EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL };
    if (process.env.EAS_BUILD_PROFILE === "production") {
      urls.EXPO_PUBLIC_TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL;
      urls.EXPO_PUBLIC_PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL;
      urls.EXPO_PUBLIC_DELETION_URL = process.env.EXPO_PUBLIC_DELETION_URL;
    }
    for (const [key, value] of Object.entries(urls)) {
      if (key === "EXPO_PUBLIC_API_URL" && !value) continue; // HTTPS Render default
      if (!value || !value.startsWith("https://") || !new URL(value).hostname) {
        throw new Error("Configure a public HTTPS URL for " + key);
      }
    }
  }
  return config;
};
