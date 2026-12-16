
// Import database functions
import {
    getDishes,
    getOrders,
    createOrder,
    completeOrder,
    cancelOrder
} from "./database.js";

// Import reusable functions
import {
    requireAuth,
    showMessage,
    hideMessage,
    formatCurrency,
    calculateEarnings,
    setDishImage,
    createElement,
    createOrderCard
} from "./common.js";


// ========================================
// APPLICATION VARIABLES
// ========================================

let currentUser = null;

let dishes = [];

let orders = [];

let selectedItems = {};

let creatingOrder = false;


// ========================================
// HTML ELEMENTS
// ========================================

const dishGrid = document.getElementById("dish-grid");

const dishSearch = document.getElementById("dish-search");

const createOrderButton =
    document.getElementById("create-order-button");

const activeOrdersContainer =
    document.getElementById("active-orders");


// ========================================
// INITIALIZE DASHBOARD
// ========================================

requireAuth(async function (user, profile) {

    currentUser = user;

    try {

        dishes = await getDishes(user.uid);

        orders = await getOrders(user.uid);

        dishes.sort(function (a, b) {

            return a.name.localeCompare(b.name);

        });

        displayDishes();

        displayActiveOrders();

        updateEarnings();

        updateSelectedOrder();

        createOrderButton.disabled = true;

    } catch (error) {

        console.error("Dashboard error:", error);

        showMessage(
            "dashboard-message",
            "Unable to load your dashboard. Please refresh.",
            "error"
        );

    } finally {

        document.getElementById("menu-loading")
            .classList.add("hidden");

        document.getElementById("orders-loading")
            .classList.add("hidden");

    }

});


// ========================================
// DISPLAY DISHES
// ========================================

function displayDishes() {

    dishGrid.textContent = "";

    const searchText = dishSearch.value.trim().toLowerCase();

    const filteredDishes = dishes.filter(function (dish) {

        return dish.name.toLowerCase().includes(searchText);

    });


    // Update dish count
    document.getElementById("dish-count").textContent =
        dishes.length + (dishes.length === 1 ? " dish" : " dishes");


    // Handle empty menu
    document.getElementById("empty-menu")
        .classList.toggle("hidden", dishes.length !== 0);


    // Handle empty search results
    document.getElementById("no-dish-results")
        .classList.toggle(
            "hidden",
            dishes.length === 0 || filteredDishes.length !== 0
        );


    // Generate dish cards
    for (const dish of filteredDishes) {

        const card = createDishCard(dish);

        dishGrid.appendChild(card);

    }

}


// ========================================
// CREATE DISH CARD
// ========================================

function createDishCard(dish) {

    const card = createElement("article", "dish-card");


    // Dish image
    const image = createElement("img", "dish-image");

    image.alt = dish.name;

    image.loading = "lazy";

    setDishImage(image, dish.imageUrl);

    card.appendChild(image);


    // Dish information
    const body = createElement("div", "dish-card-body");

    const name = createElement(
        "h3",
        "dish-name",
        dish.name
    );

    body.appendChild(name);


    // Card footer
    const footer = createElement("div", "dish-card-footer");

    const price = createElement(
        "span",
        "dish-price",
        formatCurrency(dish.price)
    );

    footer.appendChild(price);


    // Quantity controls
    const controls = createElement(
        "div",
        "quantity-control"
    );

    const minusButton = createElement(
        "button",
        "quantity-btn minus",
        "−"
    );

    minusButton.type = "button";

    minusButton.setAttribute(
        "aria-label",
        "Remove one " + dish.name
    );


    const quantity = createElement(
        "span",
        "quantity-value",
        String(selectedItems[dish.id] || 0)
    );


    const plusButton = createElement(
        "button",
        "quantity-btn",
        "+"
    );

    plusButton.type = "button";

    plusButton.setAttribute(
        "aria-label",
        "Add one " + dish.name
    );


    minusButton.disabled = !selectedItems[dish.id];


    // Decrease quantity
    minusButton.addEventListener("click", function () {

        changeQuantity(dish.id, -1);

        quantity.textContent =
            selectedItems[dish.id] || 0;

        minusButton.disabled = !selectedItems[dish.id];

    });


    // Increase quantity
    plusButton.addEventListener("click", function () {

        changeQuantity(dish.id, 1);

        quantity.textContent =
            selectedItems[dish.id] || 0;

        minusButton.disabled = !selectedItems[dish.id];

    });


    controls.appendChild(minusButton);

    controls.appendChild(quantity);

    controls.appendChild(plusButton);

    footer.appendChild(controls);

    body.appendChild(footer);

    card.appendChild(body);

    return card;

}


// ========================================
// SEARCH DISHES
// ========================================

dishSearch.addEventListener("input", function () {

    displayDishes();

});


// ========================================
// CHANGE DISH QUANTITY
// ========================================

function changeQuantity(dishId, change) {

    if (creatingOrder) {

        return;

    }

    const currentQuantity = selectedItems[dishId] || 0;

    const newQuantity = currentQuantity + change;


    if (newQuantity <= 0) {

        delete selectedItems[dishId];

    } else {

        selectedItems[dishId] = newQuantity;

    }

    updateSelectedOrder();

}


// ========================================
// UPDATE SELECTED ORDER
// ========================================

function updateSelectedOrder() {

    let totalQuantity = 0;

    let totalPrice = 0;


    for (const dish of dishes) {

        const quantity = selectedItems[dish.id] || 0;

        totalQuantity += quantity;

        totalPrice += Math.round(dish.price * 100)
            * quantity;

    }


    document.getElementById("selected-count").textContent =
        totalQuantity + (totalQuantity === 1 ? " item" : " items");


    document.getElementById("selected-total").textContent =
        formatCurrency(totalPrice / 100);


    createOrderButton.disabled =
        totalQuantity === 0 || creatingOrder;

}


// ========================================
// CREATE NEW ORDER
// ========================================

createOrderButton.addEventListener("click", async function () {

    if (!currentUser || creatingOrder) {

        return;

    }

    hideMessage("dashboard-message");

    const items = [];


    // Build the simplified order items array
    for (const dish of dishes) {

        const quantity = selectedItems[dish.id] || 0;

        if (quantity > 0) {

            items.push({
                name: dish.name,
                quantity: quantity
            });

        }

    }


    if (items.length === 0) {

        return;

    }


    creatingOrder = true;

    createOrderButton.disabled = true;

    createOrderButton.textContent = "Creating order...";


    try {

        await createOrder(currentUser.uid, items);

        // Clear selection after successful creation
        selectedItems = {};

        displayDishes();

        showMessage(
            "dashboard-message",
            "Order created successfully!",
            "success"
        );

        await refreshOrders();


    } catch (error) {

        console.error("Create order error:", error);

        showMessage(
            "dashboard-message",
            "Unable to create your order. Please try again.",
            "error"
        );

    } finally {

        creatingOrder = false;

        createOrderButton.textContent = "Create order";

        updateSelectedOrder();

    }

});


// ========================================
// DISPLAY ACTIVE ORDERS
// ========================================

function displayActiveOrders() {

    activeOrdersContainer.textContent = "";


    // Only display received orders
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


    document.getElementById("active-order-count").textContent =
        activeOrders.length;


    document.getElementById("empty-orders")
        .classList.toggle("hidden", activeOrders.length !== 0);


    // Create reusable order cards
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

    hideMessage("dashboard-message");

    await completeOrder(orderId);

    showMessage(
        "dashboard-message",
        "Order completed successfully!",
        "success"
    );

    await refreshOrders();

}


// ========================================
// CANCEL ORDER
// ========================================

async function handleCancelOrder(orderId) {

    hideMessage("dashboard-message");

    await cancelOrder(orderId);

    showMessage(
        "dashboard-message",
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

        updateEarnings();

    } catch (error) {

        console.error("Refresh orders error:", error);

        showMessage(
            "dashboard-message",
            "Unable to refresh orders. Please reload the page.",
            "error"
        );

    }

}


// ========================================
// UPDATE TODAY'S EARNINGS
// ========================================

function updateEarnings() {

    const earnings = calculateEarnings(
        orders,
        dishes,
        "today"
    );


    // Avoid showing incomplete financial totals
    if (earnings.incompleteCount > 0) {

        document.getElementById("today-revenue").textContent =
            "Unavailable";

        document.getElementById("today-profit").textContent =
            "Unavailable";

        showMessage(
            "dashboard-message",
            "Some completed orders contain dishes that no longer match your menu. Earnings cannot be calculated accurately.",
            "error"
        );

    } else {

        document.getElementById("today-revenue").textContent =
            formatCurrency(earnings.revenue);

        document.getElementById("today-profit").textContent =
            formatCurrency(earnings.profit);

    }


    document.getElementById("completed-count").textContent =
        earnings.completedCount;

}
