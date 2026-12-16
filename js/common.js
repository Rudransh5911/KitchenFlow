
// Import Firebase Authentication
import { auth } from "./firebase-config.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

// Import database functions
import { getUser } from "./database.js";


// ========================================
// AUTHENTICATION PROTECTION
// ========================================


// Protect pages from unauthorized users
export function requireAuth(callback) {

    onAuthStateChanged(auth, async function (user) {

        if (!user) {

            window.location.replace("index.html");

            return;

        }

        try {

            const profile = await getUser(user.uid);

            if (!profile || !profile.storeName.trim()) {

                window.location.replace("setup.html");

                return;

            }

            setupWorkspace(profile);

            await callback(user, profile);

        } catch (error) {

            console.error("Page initialization error:", error);

            const message =
                document.querySelector(".form-message");

            if (message) {

                showMessage(
                    message.id,
                    "Unable to load your kitchen. Please refresh the page.",
                    "error"
                );

            }

        }

    });

}


// ========================================
// WORKSPACE AND PROFILE
// ========================================


// Display the user's workspace information
export function setupWorkspace(profile) {

    const workspaceName =
        document.getElementById("workspace-name");

    const profileName =
        document.getElementById("profile-name");

    const profileEmail =
        document.getElementById("profile-email");


    if (workspaceName) {

        workspaceName.textContent = profile.storeName;

    }

    if (profileName) {

        profileName.textContent = profile.name;

    }

    if (profileEmail) {

        profileEmail.textContent = profile.email;

    }

    setupProfileMenu();

}


// Handle profile menu and logout
function setupProfileMenu() {

    const profileButton =
        document.getElementById("profile-button");

    const profileMenu =
        document.getElementById("profile-menu");

    const logoutButton =
        document.getElementById("logout-button");


    if (profileButton && profileMenu) {

        profileButton.addEventListener("click", function () {

            profileMenu.classList.toggle("hidden");

            const isOpen =
                !profileMenu.classList.contains("hidden");

            profileButton.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

        });


        // Close the profile menu when clicking outside
        document.addEventListener("click", function (event) {

            if (
                !profileMenu.contains(event.target)
                && !profileButton.contains(event.target)
            ) {

                profileMenu.classList.add("hidden");

                profileButton.setAttribute(
                    "aria-expanded",
                    "false"
                );

            }

        });

    }


    // Sign out the current user
    if (logoutButton) {

        logoutButton.addEventListener("click", async function () {

            logoutButton.disabled = true;

            try {

                await signOut(auth);

                window.location.replace("index.html");

            } catch (error) {

                console.error("Logout error:", error);

                alert("Unable to sign out. Please try again.");

                logoutButton.disabled = false;

            }

        });

    }

}


// ========================================
// FEEDBACK MESSAGES
// ========================================


// Display a success or error message
export function showMessage(elementId, message, type) {

    const element = document.getElementById(elementId);

    if (!element) {
        return;
    }

    element.textContent = message;

    element.classList.remove("hidden", "error", "success");

    element.classList.add(type);

}


// Hide a feedback message
export function hideMessage(elementId) {

    const element = document.getElementById(elementId);

    if (element) {

        element.classList.add("hidden");

    }

}


// ========================================
// CURRENCY FORMATTING
// ========================================


// Format a number as Canadian dollars
export function formatCurrency(amount) {

    return new Intl.NumberFormat("en-CA", {
        style: "currency",
        currency: "CAD"
    }).format(amount);

}


// ========================================
// DATE AND TIME FUNCTIONS
// ========================================


// Convert a Firestore timestamp to a JavaScript Date
export function getDate(timestamp) {

    if (!timestamp) {

        return null;

    }

    return timestamp.toDate();

}


// Check whether a timestamp belongs to today
export function isToday(timestamp) {

    const date = getDate(timestamp);

    if (!date) {

        return false;

    }

    const today = new Date();

    return (
        date.getFullYear() === today.getFullYear()
        && date.getMonth() === today.getMonth()
        && date.getDate() === today.getDate()
    );

}


// Format an order's time
export function formatTime(timestamp) {

    const date = getDate(timestamp);

    if (!date) {

        return "Unavailable";

    }

    return date.toLocaleTimeString("en-CA", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    });

}


// Format an order's date
export function formatDate(timestamp) {

    const date = getDate(timestamp);

    if (!date) {

        return "Unknown date";

    }

    if (isToday(timestamp)) {

        return "Today";

    }

    const yesterday = new Date();

    yesterday.setDate(yesterday.getDate() - 1);

    if (
        date.getFullYear() === yesterday.getFullYear()
        && date.getMonth() === yesterday.getMonth()
        && date.getDate() === yesterday.getDate()
    ) {

        return "Yesterday";

    }

    return date.toLocaleDateString("en-CA", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });

}


// ========================================
// ORDER CALCULATIONS
// ========================================


// Calculate revenue, cost and profit for one order
export function calculateOrderTotals(order, dishes) {

    let revenue = 0;

    let cost = 0;

    const missingDishes = [];


    for (const item of order.items) {

        const dish = dishes.find(function (dish) {

            return dish.name === item.name;

        });


        if (dish) {

            revenue += Math.round(dish.price * 100)
                * item.quantity;

            cost += Math.round(dish.cost * 100)
                * item.quantity;

        } else {

            missingDishes.push(item.name);

        }

    }


    // Do not display misleading totals
    if (missingDishes.length > 0) {

        return {
            revenue: null,
            cost: null,
            profit: null,
            missingDishes: missingDishes
        };

    }


    return {
        revenue: revenue / 100,
        cost: cost / 100,
        profit: (revenue - cost) / 100,
        missingDishes: []
    };

}


// Calculate earnings from completed orders
export function calculateEarnings(
    orders,
    dishes,
    period = "all"
) {

    let revenue = 0;

    let cost = 0;

    let completedCount = 0;

    let incompleteCount = 0;


    for (const order of orders) {

        if (order.status !== "completed") {

            continue;

        }

        if (
            period === "today"
            && !isToday(order.completedAt)
        ) {

            continue;

        }

        completedCount++;

        const totals = calculateOrderTotals(order, dishes);


        if (totals.missingDishes.length > 0) {

            incompleteCount++;

            continue;

        }


        revenue += Math.round(totals.revenue * 100);

        cost += Math.round(totals.cost * 100);

    }


    return {
        revenue: revenue / 100,
        cost: cost / 100,
        profit: (revenue - cost) / 100,
        completedCount: completedCount,
        incompleteCount: incompleteCount
    };

}


// ========================================
// IMAGE HANDLING
// ========================================


// Display a dish image or the default placeholder
export function setDishImage(image, imageUrl) {

    const placeholder = "assets/placeholder.svg";

    image.onerror = function () {

        image.onerror = null;

        image.src = placeholder;

    };

    image.src = placeholder;


    if (imageUrl) {

        try {

            const url = new URL(imageUrl);

            if (
                url.protocol === "https:"
                || url.protocol === "http:"
            ) {

                image.src = url.href;

            }

        } catch (error) {

            image.src = placeholder;

        }

    }

}


// ========================================
// DOM HELPER
// ========================================


// Create an HTML element with a class and text
export function createElement(tag, className, text = "") {

    const element = document.createElement(tag);

    if (className) {

        element.className = className;

    }

    element.textContent = text;

    return element;

}


// ========================================
// ORDER CARD
// ========================================


// Create a reusable active order card
export function createOrderCard(
    order,
    dishes,
    onComplete,
    onCancel
) {

    const card = createElement("article", "order-card");


    // Order header
    const header =
        createElement("div", "order-card-header");

    const orderInfo = createElement("div", "");

    const orderId = createElement(
        "h3",
        "order-id",
        "Order #" + order.id.slice(0, 4).toUpperCase()
    );

    const orderTime = createElement(
        "p",
        "muted text-small",
        formatTime(order.createdAt)
    );

    orderInfo.appendChild(orderId);

    orderInfo.appendChild(orderTime);


    const status = createElement(
        "span",
        "order-status status-received",
        "Received"
    );

    header.appendChild(orderInfo);

    header.appendChild(status);

    card.appendChild(header);


    // Order items
    const itemsContainer =
        createElement("div", "order-items");


    for (const item of order.items) {

        const row = createElement("div", "order-item");

        const quantity = createElement(
            "span",
            "item-quantity",
            item.quantity + "×"
        );

        const name = createElement(
            "span",
            "item-name",
            item.name
        );


        const dish = dishes.find(function (dish) {

            return dish.name === item.name;

        });


        let lineTotal = "Unavailable";

        if (dish) {

            lineTotal = formatCurrency(
                dish.price * item.quantity
            );

        }


        const price = createElement(
            "span",
            "item-price",
            lineTotal
        );

        row.appendChild(quantity);

        row.appendChild(name);

        row.appendChild(price);

        itemsContainer.appendChild(row);

    }

    card.appendChild(itemsContainer);


    // Order total
    const totals = calculateOrderTotals(order, dishes);

    const totalRow = createElement("div", "order-total");

    const totalLabel = createElement(
        "span",
        "",
        "Order total"
    );

    let totalAmount = "Unavailable";

    if (totals.revenue !== null) {

        totalAmount = formatCurrency(totals.revenue);

    }

    const totalValue = createElement(
        "strong",
        "",
        totalAmount
    );

    totalRow.appendChild(totalLabel);

    totalRow.appendChild(totalValue);

    card.appendChild(totalRow);


    // Missing dish warning
    if (totals.missingDishes.length > 0) {

        const warning = createElement(
            "p",
            "accent text-small",
            "Some dishes no longer match your menu."
        );

        card.appendChild(warning);

    }


    // Order action buttons
    const actions = createElement("div", "order-actions");

    const completeButton = createElement(
        "button",
        "btn btn-primary full-width",
        "Mark as done"
    );

    completeButton.type = "button";


    const cancelButton = createElement(
        "button",
        "btn btn-text full-width",
        "Cancel order"
    );

    cancelButton.type = "button";


    // Complete order
    completeButton.addEventListener("click", async function () {

        completeButton.disabled = true;

        cancelButton.disabled = true;

        completeButton.textContent = "Completing...";

        try {

            await onComplete(order.id);

        } catch (error) {

            console.error("Complete order error:", error);

            alert("Unable to complete this order.");

        } finally {

            completeButton.disabled = false;

            cancelButton.disabled = false;

            completeButton.textContent = "Mark as done";

        }

    });


    // Cancel order
    cancelButton.addEventListener("click", async function () {

        const confirmed = confirm(
            "Are you sure you want to cancel this order?"
        );

        if (!confirmed) {

            return;

        }

        completeButton.disabled = true;

        cancelButton.disabled = true;

        cancelButton.textContent = "Cancelling...";

        try {

            await onCancel(order.id);

        } catch (error) {

            console.error("Cancel order error:", error);

            alert("Unable to cancel this order.");

        } finally {

            completeButton.disabled = false;

            cancelButton.disabled = false;

            cancelButton.textContent = "Cancel order";

        }

    });


    actions.appendChild(completeButton);

    actions.appendChild(cancelButton);

    card.appendChild(actions);

    return card;

}
