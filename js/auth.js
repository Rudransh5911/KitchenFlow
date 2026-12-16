
// Import Firebase Authentication
import { auth } from "./firebase-config.js";

// Import Firebase Authentication functions
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

// Import database functions
import {
    createUser,
    getUser
} from "./database.js";


// ========================================
// HTML ELEMENTS
// ========================================

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("toggle-password");
const forgotPassword = document.getElementById("forgot-password");

let authenticationInProgress = false;


// ========================================
// HELPER FUNCTIONS
// ========================================


// Display a feedback message
function showMessage(elementId, message, type) {

    const element = document.getElementById(elementId);

    element.textContent = message;

    element.classList.remove("hidden", "error", "success");

    element.classList.add(type);

}


// Hide a feedback message
function hideMessage(elementId) {

    const element = document.getElementById(elementId);

    element.classList.add("hidden");

}


// Convert Firebase errors into readable messages
function getErrorMessage(error) {

    switch (error.code) {

        case "auth/invalid-email":
            return "Please enter a valid email address.";

        case "auth/email-already-in-use":
            return "An account with this email already exists.";

        case "auth/weak-password":
            return "Your password must meet the password requirements.";

        case "auth/invalid-credential":
        case "auth/user-not-found":
        case "auth/wrong-password":
            return "Incorrect email or password.";

        case "auth/too-many-requests":
            return "Too many attempts. Please try again later.";

        case "auth/network-request-failed":
            return "Please check your internet connection.";

        case "auth/user-disabled":
            return "This account has been disabled.";

        default:
            return "Something went wrong. Please try again.";

    }

}


// Redirect a user based on their kitchen setup
async function redirectUser(user) {

    const profile = await getUser(user.uid);

    if (profile === null) {

        window.location.replace("setup.html");

    } else if (profile.storeName.trim() === "") {

        window.location.replace("setup.html");

    } else {

        window.location.replace("dashboard.html");

    }

}


// ========================================
// PASSWORD VISIBILITY
// ========================================

if (togglePassword && passwordInput) {

    togglePassword.addEventListener("click", function () {

        if (passwordInput.type === "password") {

            passwordInput.type = "text";

            togglePassword.setAttribute(
                "aria-label",
                "Hide password"
            );

        } else {

            passwordInput.type = "password";

            togglePassword.setAttribute(
                "aria-label",
                "Show password"
            );

        }

    });

}


// ========================================
// USER REGISTRATION
// ========================================

if (registerForm) {

    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (authenticationInProgress) {
            return;
        }

        hideMessage("register-message");

        const name = document.getElementById("name").value.trim();

        const email = document.getElementById("email").value.trim();

        const password = passwordInput.value;

        const registerButton =
            document.getElementById("register-button");


        // Validate input
        if (name === "" || email === "" || password === "") {

            showMessage(
                "register-message",
                "Please complete all fields.",
                "error"
            );

            return;

        }

        if (password.length < 6) {

            showMessage(
                "register-message",
                "Your password must contain at least 6 characters.",
                "error"
            );

            return;

        }


        authenticationInProgress = true;

        registerButton.disabled = true;

        registerButton.textContent = "Creating account...";

        let accountCreated = false;


        try {

            // Create Firebase Authentication account
            const credential =
                await createUserWithEmailAndPassword(
                    auth,
                    email,
                    password
                );

            const user = credential.user;

            accountCreated = true;


            // Create Firestore user profile
            await createUser(
                user.uid,
                name,
                user.email
            );


            // Redirect to kitchen setup
            window.location.replace("setup.html");


        } catch (error) {

            console.error("Registration error:", error);

            if (accountCreated) {

                // Account exists but profile creation failed
                try {

                    await signOut(auth);

                } catch (signOutError) {

                    console.error(signOutError);

                }

                showMessage(
                    "register-message",
                    "Your account was created, but setup failed. Please sign in to finish setting up your kitchen.",
                    "error"
                );

            } else {

                showMessage(
                    "register-message",
                    getErrorMessage(error),
                    "error"
                );

            }

        } finally {

            authenticationInProgress = false;

            registerButton.disabled = false;

            registerButton.textContent = "Create account";

        }

    });

}


// ========================================
// USER LOGIN
// ========================================

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (authenticationInProgress) {
            return;
        }

        hideMessage("login-message");

        const email = document.getElementById("email").value.trim();

        const password = passwordInput.value;

        const loginButton =
            document.getElementById("login-button");


        // Validate input
        if (email === "" || password === "") {

            showMessage(
                "login-message",
                "Please enter your email and password.",
                "error"
            );

            return;

        }


        authenticationInProgress = true;

        loginButton.disabled = true;

        loginButton.textContent = "Signing in...";


        try {

            // Sign in using Firebase Authentication
            const credential =
                await signInWithEmailAndPassword(
                    auth,
                    email,
                    password
                );


            // Check whether kitchen setup is complete
            await redirectUser(credential.user);


        } catch (error) {

            console.error("Login error:", error);

            showMessage(
                "login-message",
                getErrorMessage(error),
                "error"
            );

        } finally {

            authenticationInProgress = false;

            loginButton.disabled = false;

            loginButton.textContent = "Sign in";

        }

    });

}


// ========================================
// PASSWORD RESET
// ========================================

if (forgotPassword) {

    forgotPassword.addEventListener("click", async function () {

        if (authenticationInProgress) {
            return;
        }

        hideMessage("login-message");

        const email = document.getElementById("email").value.trim();


        if (email === "") {

            showMessage(
                "login-message",
                "Enter your email address first.",
                "error"
            );

            document.getElementById("email").focus();

            return;

        }


        authenticationInProgress = true;

        forgotPassword.disabled = true;


        try {

            await sendPasswordResetEmail(auth, email);

            showMessage(
                "login-message",
                "If an account exists with this email, a password reset link will be sent.",
                "success"
            );

        } catch (error) {

            console.error("Password reset error:", error);

            if (error.code === "auth/user-not-found") {

                showMessage(
                    "login-message",
                    "If an account exists with this email, a password reset link will be sent.",
                    "success"
                );

            } else {

                showMessage(
                    "login-message",
                    getErrorMessage(error),
                    "error"
                );

            }

        } finally {

            authenticationInProgress = false;

            forgotPassword.disabled = false;

        }

    });

}


// ========================================
// AUTHENTICATION STATE
// ========================================


// Redirect users who are already signed in
onAuthStateChanged(auth, async function (user) {

    if (user && !authenticationInProgress) {

        try {

            await redirectUser(user);

        } catch (error) {

            console.error("Authentication state error:", error);

            if (loginForm) {

                showMessage(
                    "login-message",
                    "Unable to load your kitchen. Please try again.",
                    "error"
                );

            } else if (registerForm) {

                showMessage(
                    "register-message",
                    "Unable to load your kitchen. Please try again.",
                    "error"
                );

            }

        }

    }

});
