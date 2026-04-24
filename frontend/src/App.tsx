import { useIsAuthenticated, useMsal } from "@azure/msal-react";
import { loginRequest } from "./authConfig";
import Dashboard from "./components/Dashboard";

function App() {
  const { instance, accounts } = useMsal();
  const isAuthenticated = useIsAuthenticated();

  const handleLogin = () => {
    instance.loginRedirect(loginRequest);
  };

  const handleLogout = () => {
    instance.logoutRedirect();
  };

  return (
    <div style={{ fontFamily: "sans-serif" }}>
      {/* Top Navigation Bar */}
      <div
        style={{
          background: "#0078d4",
          color: "white",
          padding: "1rem 2rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h2 style={{ margin: 0 }}>☁️ C9 Azure Cost Hub</h2>
        {isAuthenticated ? (
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <span style={{ fontSize: "14px" }}>
              {accounts[0]?.name || accounts[0]?.username}
            </span>
            <button
              onClick={handleLogout}
              style={{
                background: "white",
                color: "#0078d4",
                border: "none",
                padding: "6px 16px",
                borderRadius: "4px",
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              Sign Out
            </button>
          </div>
        ) : null}
      </div>
      {/* Main Content */}
      {isAuthenticated ? (
        <Dashboard account={accounts[0]} instance={instance} />
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: "80vh",
            gap: "1rem",
          }}
        >
          <h1>Welcome to C9 Azure Cost Hub</h1>
          <p style={{ color: "#666" }}>Sign in with your Microsoft account to view Azure costs</p>
          <button
            onClick={handleLogin}
            style={{
              background: "#0078d4",
              color: "white",
              border: "none",
              padding: "12px 32px",
              borderRadius: "4px",
              fontSize: "16px",
              cursor: "pointer",
            }}
          >
            Sign In with Microsoft
          </button>
        </div>
      )}
    </div>
  );
}

export default App;