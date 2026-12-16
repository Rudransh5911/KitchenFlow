
// Import Firebase Authentication
import { auth } from "./firebase-config.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

// Import database functions
import {
    createUser,
    getUser,
    updateStoreName
} from "./database.js";

// Import reusable functions
import {
    showMessage,
    hideMessage
} from "./common.js";


// ========================================
// HTML ELEMENTS
// ========================================

const setupForm = document.getElementById("setup-form");

const storeNameInput = document.getElementById("store-name");

const setupButton = document.getElementById("setup-button");


// ========================================
// APPLICATION VARIABLES
// ========================================

let currentUser = null;

let currentProfile = null;

let setupInProgress = false;


// Disable the button until authentication is ready
setupButton.disabled = true;


// ========================================
// AUTHENTICATION CHECK
// ========================================

onAuthStateChanged(auth, async function (user) {

    if (!user) {

        window.location.replace("index.html");

        return;

    }

    currentUser = user;


    try {

        // Retrieve the user's Firestore profile
        currentProfile = await getUser(user.uid);


        // Redirect if kitchen setup is already complete
        if (
            currentProfile
            && currentProfile.storeName.trim() !== ""
        ) {

            window.location.replace("dashboard.html");

            return;

        }


        // Enable kitchen setup
        setupButton.disabled = false;


    } catch (error) {

        console.error("Setup initialization error:", error);

        showMessage(
            "setup-message",
            "Unable to load your account. Please refresh the page.",
            "error"
        );

    }

});


// ========================================
// KITCHEN SETUP
// ========================================

setupForm.addEventListener("submit", async function (event) {

    event.preventDefault();


    // Prevent unauthorized or duplicate submissions
    if (!currentUser || setupInProgress) {

        return;

    }

    hideMessage("setup-message");


    const storeName = storeNameInput.value.trim();


    // Validate kitchen name
    if (storeName === "") {

        showMessage(
            "setup-message",
            "Please enter your kitchen name.",
            "error"
        );

        return;

    }


    if (storeName.length > 60) {

        showMessage(
            "setup-message",
            "Your kitchen name cannot exceed 60 characters.",
            "error"
        );

        return;

    }


    setupInProgress = true;

    setupButton.disabled = true;

    setupButton.textContent = "Setting up your kitchen...";


    try {

        // Recover a missing user profile if necessary
        if (!currentProfile) {

            const name = currentUser.displayName || "Chef";

            await createUser(
                currentUser.uid,
                name,
                currentUser.email
            );

            currentProfile = await getUser(currentUser.uid);

        }


        // Save the personalized kitchen name
        await updateStoreName(
            currentUser.uid,
            storeName
        );


        // Display success message
        showMessage(
            "setup-message",
            "Your kitchen is ready!",
            "success"
        );


        // Redirect to dashboard
        window.location.replace("dashboard.html");


    } catch (error) {

        console.error("Kitchen setup error:", error);

        showMessage(
            "setup-message",
            "Unable to set up your kitchen. Please try again.",
            "error"
        );


    } finally {

        setupInProgress = false;

        setupButton.disabled = false;

        setupButton.textContent = "Create my kitchen";

    }

});
