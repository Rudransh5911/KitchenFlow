
// Import database functions
import {
    getDishes,
    getOrders
} from "./database.js";

// Import reusable functions
import {
    requireAuth,
    showMessage,
    hideMessage,
    formatCurrency,
    formatDate,
    formatTime,
    isToday,
    calculateOrderTotals,
    calculateEarnings,
    createElement
} from "./common.js";


// ========================================
// APPLICATION VARIABLES
// ========================================

let dishes = [];

let orders = [];

let selectedPeriod = "today";

let selectedStatus = "all";

let historyReady = false;


// ========================================
// HTML ELEMENTS
// ========================================

const periodSelect =
    document.getElementById("period-select");

const historyList =
    document.getElementById("history-list");

const filterButtons =
    document.querySelectorAll(".filter-btn");

const emptyHistory =
    document.getElementById("empty-history");

const historyLoading =
    document.getElementById("history-loading");


// ========================================
// INITIALIZE HISTORY PAGE
// ========================================

requireAuth(async function (user, profile) {

    try {

        dishes = await getDishes(user.uid);

        orders = await getOrders(user.uid);

        selectedPeriod = periodSelect.value;

        historyReady = true;

        updateEarnings();

        displayHistory();

    } catch (error) {

        console.error("History loading error:", error);

        showMessage(
            "history-message",
            "Unable to load your history. Please refresh.",
            "error"
        );

    } finally {

        historyLoading.classList.add("hidden");

    }

});


// ========================================
// PERIOD FILTER
// ========================================

periodSelect.addEventListener("change", function () {

    selectedPeriod = periodSelect.value;

    if (!historyReady) {

        return;

    }

    updateEarnings();

    displayHistory();

});


// ========================================
// STATUS FILTER
// ========================================

for (const button of filterButtons) {

    button.addEventListener("click", function () {

        selectedStatus = button.dataset.status;


        // Update active filter button
        for (const filterButton of filterButtons) {

            filterButton.classList.remove("active");

            filterButton.setAttribute(
                "aria-pressed",
                "false"
            );

        }


        button.classList.add("active");

        button.setAttribute("aria-pressed", "true");


        if (historyReady) {

            displayHistory();

        }

    });

}


// ========================================
// UPDATE EARNINGS
// ========================================

function updateEarnings() {

    hideMessage("history-message");


    const earnings = calculateEarnings(
        orders,
        dishes,
        selectedPeriod
    );


    // Update revenue heading
    document.getElementById("revenue-label").textContent =
        selectedPeriod === "today"
            ? "Today's revenue"
            : "All-time revenue";


    // Check for missing dish information
    if (earnings.incompleteCount > 0) {

        document.getElementById("history-revenue")
            .textContent = "Unavailable";

        document.getElementById("history-profit")
            .textContent = "Unavailable";

        document.getElementById("history-cost")
            .textContent = "Unavailable";


        showMessage(
            "history-message",
            "Some completed orders contain dishes that no longer match your menu. Earnings cannot be calculated accurately.",
            "error"
        );

    } else {

        document.getElementById("history-revenue")
            .textContent = formatCurrency(earnings.revenue);

        document.getElementById("history-profit")
            .textContent = formatCurrency(earnings.profit);

        document.getElementById("history-cost")
            .textContent = formatCurrency(earnings.cost);

    }


    document.getElementById("completed-count")
        .textContent = earnings.completedCount;

}


// ========================================
// GET HISTORY TIMESTAMP
// ========================================

function getHistoryTimestamp(order) {

    if (order.status === "completed") {

        return order.completedAt;

    }

    return order.createdAt;

}


// ========================================
// FILTER HISTORY ORDERS
// ========================================

function getFilteredOrders() {

    const filteredOrders = orders.filter(function (order) {

        // Exclude active orders
        if (
            order.status !== "completed"
            && order.status !== "cancelled"
        ) {

            return false;

        }


        // Apply period filter
        if (selectedPeriod === "today") {

            const timestamp = getHistoryTimestamp(order);

            if (!isToday(timestamp)) {

                return false;

            }

        }


        // Apply status filter
        if (
            selectedStatus !== "all"
            && order.status !== selectedStatus
        ) {

            return false;

        }

        return true;

    });


    // Sort newest orders first
    filteredOrders.sort(function (a, b) {

        const firstTimestamp = getHistoryTimestamp(a);

        const secondTimestamp = getHistoryTimestamp(b);


        const firstTime = firstTimestamp
            ? firstTimestamp.toMillis()
            : 0;

        const secondTime = secondTimestamp
            ? secondTimestamp.toMillis()
            : 0;

        return secondTime - firstTime;

    });

    return filteredOrders;

}


// ========================================
// DISPLAY ORDER HISTORY
// ========================================

function displayHistory() {

    historyList.textContent = "";

    const filteredOrders = getFilteredOrders();


    // Update displayed order count
    document.getElementById("history-count").textContent =
        filteredOrders.length
        + (filteredOrders.length === 1 ? " order" : " orders");


    // Show empty state
    emptyHistory.classList.toggle(
        "hidden",
        filteredOrders.length !== 0
    );


    let previousDate = "";


    // Group orders by date
    for (const order of filteredOrders) {

        const timestamp = getHistoryTimestamp(order);

        const date = formatDate(timestamp);


        // Create a heading for each new date
        if (date !== previousDate) {

            const dateHeading = createElement(
                "h3",
                "history-date",
                date
            );

            historyList.appendChild(dateHeading);

            previousDate = date;

        }


        const card = createHistoryCard(order);

        historyList.appendChild(card);

    }

}


// ========================================
// CREATE HISTORY CARD
// ========================================

function createHistoryCard(order) {

    const totals = calculateOrderTotals(order, dishes);

    const timestamp = getHistoryTimestamp(order);

    const isCompleted = order.status === "completed";


    const card = createElement(
        "article",
        "history-card"
    );


    // Expandable card header
    const header = createElement(
        "button",
        "history-card-header"
    );

    header.type = "button";

    header.setAttribute("aria-expanded", "false");

    header.setAttribute(
        "aria-controls",
        "history-details-" + order.id
    );


    // Status icon
    const statusIcon = createElement(
        "span",
        "history-icon",
        isCompleted ? "✓" : "×"
    );

    statusIcon.setAttribute("aria-hidden", "true");

    statusIcon.style.color = isCompleted
        ? "var(--success)"
        : "var(--primary)";


    header.appendChild(statusIcon);


    // Order information
    const info = createElement(
        "div",
        "history-info"
    );

    const orderId = createElement(
        "h3",
        "",
        "Order #" + order.id.slice(0, 4).toUpperCase()
    );


    const status = createElement(
        "p",
        "muted text-small",
        (isCompleted ? "Completed" : "Cancelled")
        + " · "
        + formatTime(timestamp)
    );


    info.appendChild(orderId);

    info.appendChild(status);

    header.appendChild(info);


    // Order amount
    const amount = createElement(
        "strong",
        isCompleted
            ? "history-amount"
            : "history-amount cancelled",
        totals.revenue === null
            ? "Unavailable"
            : formatCurrency(totals.revenue)
    );


    header.appendChild(amount);


    // Expand and collapse indicator
    const arrow = createElement(
        "span",
        "muted",
        "⌄"
    );

    arrow.setAttribute("aria-hidden", "true");

    header.appendChild(arrow);

    card.appendChild(header);


    // Order details
    const details = createHistoryDetails(order, totals);

    details.id = "history-details-" + order.id;

    card.appendChild(details);


    // Expand or collapse order details
    header.addEventListener("click", function () {

        const isHidden = details.classList.contains("hidden");

        details.classList.toggle("hidden");

        header.setAttribute(
            "aria-expanded",
            String(isHidden)
        );

        arrow.textContent = isHidden ? "⌃" : "⌄";

    });

    return card;

}


// ========================================
// CREATE EXPANDABLE ORDER DETAILS
// ========================================

function createHistoryDetails(order, totals) {

    const details = createElement(
        "div",
        "history-details hidden"
    );


    const itemsContainer = createElement(
        "div",
        "order-items"
    );


    // Display each ordered dish
    for (const item of order.items) {

        const dish = dishes.find(function (dish) {

            return dish.name === item.name;

        });


        const row = createElement(
            "div",
            "order-item"
        );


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


        let itemTotal = "Unavailable";


        if (dish) {

            const priceInCents =
                Math.round(dish.price * 100);

            itemTotal = formatCurrency(
                priceInCents * item.quantity / 100
            );

        }


        const price = createElement(
            "span",
            "item-price",
            itemTotal
        );


        row.appendChild(quantity);

        row.appendChild(name);

        row.appendChild(price);

        itemsContainer.appendChild(row);

    }


    details.appendChild(itemsContainer);


    // Display order total
    const orderTotal = createSummaryRow(
        "Order total",
        totals.revenue
    );

    details.appendChild(orderTotal);


    // Completed orders contribute to earnings
    if (order.status === "completed") {

        const productionCost = createSummaryRow(
            "Production cost",
            totals.cost
        );


        const grossProfit = createSummaryRow(
            "Gross profit",
            totals.profit
        );


        details.appendChild(productionCost);

        details.appendChild(grossProfit);

    } else {

        const cancelledMessage = createElement(
            "p",
            "muted text-small",
            "This cancelled order is not included in your earnings."
        );

        details.appendChild(cancelledMessage);

    }


    // Missing dish warning
    if (totals.missingDishes.length > 0) {

        const warning = createElement(
            "p",
            "accent text-small",
            "Some dishes no longer match your menu."
        );

        details.appendChild(warning);

    }

    return details;

}


// ========================================
// CREATE FINANCIAL SUMMARY ROW
// ========================================

function createSummaryRow(label, amount) {

    const row = createElement(
        "div",
        "order-total"
    );


    const labelElement = createElement(
        "span",
        "",
        label
    );


    const amountElement = createElement(
        "strong",
        "",
        amount === null
            ? "Unavailable"
            : formatCurrency(amount)
    );


    row.appendChild(labelElement);

    row.appendChild(amountElement);

    return row;

}
