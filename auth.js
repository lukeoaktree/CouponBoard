/*
  CouponBoard - auth.js
  Handles accounts: registering, logging in, logging out, and making sure
  only logged-in users can open the inside pages.

  Where things are saved (browser localStorage):
    cb_users        -> array of { username, email, password }
    cb_currentUser  -> the username that is logged in right now
*/

let authMode = "login"; // "login" or "register" (which tab is showing)

// Switches the login card between the "Log In" and "Register" tabs
function toggleAuthMode(mode) {
  authMode = mode;
  document.getElementById("auth-submit-btn").textContent = mode === "login" ? "Log In" : "Register";
  // The email box only shows up when registering
  document.getElementById("email-group").style.display = mode === "register" ? "block" : "none";
  document.getElementById("form-message").textContent = "";
}

// Runs when the Log In / Register button is clicked
function handleAuth() {
  let username = document.getElementById("auth-username").value.trim();
  let password = document.getElementById("auth-password").value.trim();
  let email = document.getElementById("auth-email").value.trim();
  let msg = document.getElementById("form-message");

  let users = JSON.parse(localStorage.getItem("cb_users")) || [];

  // Nothing can be left blank
  if (!username || !password || (authMode === "register" && !email)) {
    msg.className = "error";
    msg.textContent = "Please fill in all required fields.";
    return;
  }

  if (authMode === "register") {
    // Usernames must be unique (not case-sensitive)
    let exists = users.some((u) => u.username.toLowerCase() === username.toLowerCase());
    if (exists) {
      msg.className = "error";
      msg.textContent = "That username is already taken.";
      return;
    }
    users.push({ username: username, email: email, password: password });
    localStorage.setItem("cb_users", JSON.stringify(users));
    localStorage.setItem("cb_currentUser", username);
  } else {
    let validUser = users.find(
      (u) => u.username.toLowerCase() === username.toLowerCase() && u.password === password
    );
    if (!validUser) {
      msg.className = "error";
      msg.textContent = "Invalid username or password.";
      return;
    }
    localStorage.setItem("cb_currentUser", validUser.username);
  }

  // Show the welcome splash screen again after every new login
  sessionStorage.removeItem("splashSeen");
  window.location.href = "home.html";
}

// Called at the top of every inside page.
// - Not logged in? Send the visitor back to the login page.
// - Logged in? Show "Logout (name)" in the menu and make it work.
function requireLogin() {
  let currentUser = localStorage.getItem("cb_currentUser");
  if (!currentUser) {
    window.location.href = "index.html";
    return null;
  }

  let navAuth = document.getElementById("nav-auth");
  if (navAuth) {
    navAuth.textContent = "Logout (" + currentUser + ")";
    navAuth.href = "#";
    navAuth.onclick = function (e) {
      e.preventDefault();
      localStorage.removeItem("cb_currentUser");
      sessionStorage.removeItem("splashSeen");
      window.location.href = "index.html";
    };
  }
  return currentUser;
}
