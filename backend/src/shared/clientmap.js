const CLIENT_MAP = {
  "C9-AzureCostHub-Internal": {
    name: "Cloud9 Internal",
    subscriptions: ["5d11658b-b2d4-4c09-98d5-18b27ebb349f"]
  }
};

function getClientConfig(groupName) {
  const config = CLIENT_MAP[groupName];
  if (!config) throw new Error(`No config for group: ${groupName}`);
  return config;
}

module.exports = { CLIENT_MAP, getClientConfig };