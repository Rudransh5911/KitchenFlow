
// Import database functions
import {
    getDishes,
    getOrders,
    completeOrder,
    cancelOrder
} from "./database.js";

// Import reusable functions
import {
    requireAuth,
    showMessage,
    hideMessage,
    createOrderCard
} from "./common.js";


// ========================================
// APPLICATION VARIABLES
// ========================================

let currentUser = null;

let dishes = [];

let orders = [];


// ========================================
// HTML ELEMENTS
// ========================================

const activeOrdersContainer =
    document.getElementById("active-orders");

const activeOrderCount =
    document.getElementById("active-order-count");

const emptyOrders =
    document.getElementById("empty-orders");

const ordersLoading =
    document.getElementById("orders-loading");


// ========================================
// INITIALIZE ORDERS PAGE
// ========================================

requireAuth(async function (user, profile) {

    currentUser = user;

    try {

        dishes = await getDishes(user.uid);

        orders = await getOrders(user.uid);

        displayActiveOrders();

    } catch (error) {

        console.error("Orders page error:", error);

        showMessage(
            "orders-message",
            "Unable to load your orders. Please refresh the page.",
            "error"
        );

    } finally {

        ordersLoading.classList.add("hidden");

    }

});


// ========================================
// DISPLAY ACTIVE ORDERS
// ========================================

function displayActiveOrders() {

    activeOrdersContainer.textContent = "";


    // Filter received orders
    const activeOrders = orders.filter(function (order) {

        return order.status === "received";

    });


    // Sort oldest orders first
    activeOrders.sort(function (a, b) {

        const firstTime = a.createdAt
            ? a.createdAt.toMillis()
            : 0;

        const secondTime = b.createdAt
            ? b.createdAt.toMillis()
            : 0;

        return firstTime - secondTime;

    });


    // Update active order count
    activeOrderCount.textContent = activeOrders.length;


    // Show empty state when no orders exist
    emptyOrders.classList.toggle(
        "hidden",
        activeOrders.length !== 0
    );


    // Generate order cards
    for (const order of activeOrders) {

        const card = createOrderCard(
            order,
            dishes,
            handleCompleteOrder,
            handleCancelOrder
        );

        activeOrdersContainer.appendChild(card);

    }

}


// ========================================
// COMPLETE ORDER
// ========================================

async function handleCompleteOrder(orderId) {

    hideMessage("orders-message");

    await completeOrder(orderId);

    showMessage(
        "orders-message",
        "Order completed successfully!",
        "success"
    );

    await refreshOrders();

}


// ========================================
// CANCEL ORDER
// ========================================

async function handleCancelOrder(orderId) {

    hideMessage("orders-message");

    await cancelOrder(orderId);

    showMessage(
        "orders-message",
        "Order cancelled.",
        "success"
    );

    await refreshOrders();

}


// ========================================
// REFRESH ORDERS
// ========================================

async function refreshOrders() {

    try {

        orders = await getOrders(currentUser.uid);

        displayActiveOrders();

    } catch (error) {

        console.error("Refresh orders error:", error);

        showMessage(
            "orders-message",
            "Unable to refresh orders. Please reload the page.",
            "error"
        );

    }

}
