export const msalConfig = {
  auth: {
    clientId: "1685bec2-b403-40fb-927b-9ae37ea91fc6",
    authority: "https://login.microsoftonline.com/801de8ab-cb79-4ac1-a152-060e60394371",
    redirectUri: "http://localhost:5173",
  },
  cache: {
    cacheLocation: "sessionStorage",
    storeAuthStateInCookie: false,
  },
};

export const loginRequest = { scopes: ["User.Read"] };