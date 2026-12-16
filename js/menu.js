
// Import database functions
import {
    getDishes,
    addDish,
    updateDish
} from "./database.js";

// Import reusable functions
import {
    requireAuth,
    showMessage,
    hideMessage,
    formatCurrency,
    setDishImage,
    createElement
} from "./common.js";


// ========================================
// APPLICATION VARIABLES
// ========================================

let currentUser = null;

let dishes = [];

let editingDishId = null;

let savingDish = false;

let menuReady = false;


// ========================================
// HTML ELEMENTS
// ========================================

const dishForm = document.getElementById("dish-form");

const dishFormTitle =
    document.getElementById("dish-form-title");

const dishName = document.getElementById("dish-name");

const dishPrice = document.getElementById("dish-price");

const dishCost = document.getElementById("dish-cost");

const dishImageUrl =
    document.getElementById("dish-image-url");

const imagePreview =
    document.getElementById("image-preview");

const profitPreview =
    document.getElementById("profit-preview");

const menuGrid = document.getElementById("menu-grid");

const dishSearch = document.getElementById("dish-search");

const addDishButton =
    document.getElementById("add-dish-button");

const saveDishButton =
    document.getElementById("save-dish-button");

const cancelDishButton =
    document.getElementById("cancel-dish-button");

const closeDishForm =
    document.getElementById("close-dish-form");

const emptyAddDishButton =
    document.getElementById("empty-add-dish-button");

const editWarning =
    document.getElementById("edit-warning");


addDishButton.disabled = true;

emptyAddDishButton.disabled = true;


// ========================================
// INITIALIZE MENU PAGE
// ========================================

requireAuth(async function (user, profile) {

    currentUser = user;

    try {

        await refreshMenu();

        menuReady = true;

        addDishButton.disabled = false;

        emptyAddDishButton.disabled = false;

    } catch (error) {

        console.error("Menu loading error:", error);

        showMessage(
            "menu-message",
            "Unable to load your menu. Please refresh the page.",
            "error"
        );

    } finally {

        document.getElementById("menu-loading")
            .classList.add("hidden");

    }

});


// ========================================
// REFRESH MENU
// ========================================

async function refreshMenu() {

    dishes = await getDishes(currentUser.uid);

    dishes.sort(function (a, b) {

        return a.name.localeCompare(b.name);

    });

    displayMenu();

}


// ========================================
// DISPLAY MENU
// ========================================

function displayMenu() {

    menuGrid.textContent = "";

    const searchText =
        dishSearch.value.trim().toLowerCase();


    const filteredDishes = dishes.filter(function (dish) {

        return dish.name.toLowerCase().includes(searchText);

    });


    // Update total dish count
    document.getElementById("dish-count").textContent =
        dishes.length;


    // Display empty menu state
    document.getElementById("empty-menu")
        .classList.toggle("hidden", dishes.length !== 0);


    // Display empty search results
    document.getElementById("no-dish-results")
        .classList.toggle(
            "hidden",
            dishes.length === 0 || filteredDishes.length !== 0
        );


    // Generate menu cards
    for (const dish of filteredDishes) {

        const card = createMenuCard(dish);

        menuGrid.appendChild(card);

    }

}


// ========================================
// CREATE MENU CARD
// ========================================

function createMenuCard(dish) {

    const card = createElement("article", "menu-item");


    // Dish image
    const image = createElement("img", "menu-item-image");

    image.alt = dish.name;

    image.loading = "lazy";

    setDishImage(image, dish.imageUrl);

    card.appendChild(image);


    // Dish information
    const info = createElement("div", "menu-item-info");

    const name = createElement(
        "h3",
        "",
        dish.name
    );

    const cost = createElement(
        "p",
        "muted",
        "Cost: " + formatCurrency(dish.cost)
    );


    // Calculate profit per dish
    const profitAmount = (
        Math.round(dish.price * 100)
        - Math.round(dish.cost * 100)
    ) / 100;


    const profit = createElement(
        "p",
        "dish-profit",
        "Profit: " + formatCurrency(profitAmount)
    );

    if (profitAmount < 0) {

        profit.style.color = "var(--primary)";

    }


    info.appendChild(name);

    info.appendChild(cost);

    info.appendChild(profit);

    card.appendChild(info);


    // Dish price and edit button
    const actions = createElement(
        "div",
        "menu-item-actions"
    );

    const price = createElement(
        "strong",
        "dish-price",
        formatCurrency(dish.price)
    );


    const editButton = createElement(
        "button",
        "icon-btn"
    );

    editButton.type = "button";

    editButton.setAttribute(
        "aria-label",
        "Edit " + dish.name
    );


    // Static pencil icon
    editButton.innerHTML = `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
        >
            <path d="m16 3 5 5"/>
            <path d="M4 20l4-1 13-13-4-4L4 15z"/>
        </svg>
    `;


    editButton.addEventListener("click", function () {

        openEditForm(dish.id);

    });


    actions.appendChild(price);

    actions.appendChild(editButton);

    card.appendChild(actions);

    return card;

}


// ========================================
// SEARCH MENU
// ========================================

dishSearch.addEventListener("input", function () {

    displayMenu();

});


// ========================================
// OPEN ADD DISH FORM
// ========================================

function openAddForm() {

    if (!menuReady || savingDish) {

        return;

    }

    editingDishId = null;

    dishForm.reset();

    hideMessage("dish-form-message");

    dishFormTitle.textContent = "Add new dish";

    saveDishButton.textContent = "Add dish";

    editWarning.classList.add("hidden");

    setDishImage(imagePreview, "");

    updateProfitPreview();

    openForm();

}


addDishButton.addEventListener("click", openAddForm);

emptyAddDishButton.addEventListener("click", openAddForm);


// ========================================
// OPEN EDIT DISH FORM
// ========================================

function openEditForm(dishId) {

    if (!menuReady || savingDish) {

        return;

    }


    const dish = dishes.find(function (dish) {

        return dish.id === dishId;

    });


    if (!dish) {

        return;

    }


    editingDishId = dish.id;

    hideMessage("dish-form-message");

    dishFormTitle.textContent = "Edit dish";

    saveDishButton.textContent = "Save changes";


    // Populate existing dish information
    dishName.value = dish.name;

    dishPrice.value = dish.price;

    dishCost.value = dish.cost;

    dishImageUrl.value = dish.imageUrl || "";


    editWarning.classList.remove("hidden");

    setDishImage(imagePreview, dish.imageUrl);

    updateProfitPreview();

    openForm();

}


// ========================================
// OPEN AND CLOSE FORM
// ========================================

function openForm() {

    dishForm.classList.remove("hidden");

    addDishButton.setAttribute("aria-expanded", "true");

    dishForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    dishName.focus({
        preventScroll: true
    });

}


function closeForm() {

    if (savingDish) {

        return;

    }

    dishForm.classList.add("hidden");

    addDishButton.setAttribute("aria-expanded", "false");

    dishForm.reset();

    editingDishId = null;

    hideMessage("dish-form-message");

    editWarning.classList.add("hidden");

    setDishImage(imagePreview, "");

    updateProfitPreview();

}


closeDishForm.addEventListener("click", closeForm);

cancelDishButton.addEventListener("click", closeForm);


// ========================================
// LIVE PROFIT PREVIEW
// ========================================

function updateProfitPreview() {

    const price = Number(dishPrice.value);

    const cost = Number(dishCost.value);


    const profit = (
        Math.round(price * 100)
        - Math.round(cost * 100)
    ) / 100;


    profitPreview.textContent = formatCurrency(profit);


    if (profit < 0) {

        profitPreview.style.color = "var(--primary)";

    } else {

        profitPreview.style.color = "var(--success)";

    }

}


dishPrice.addEventListener("input", updateProfitPreview);

dishCost.addEventListener("input", updateProfitPreview);


// ========================================
// LIVE IMAGE PREVIEW
// ========================================

dishImageUrl.addEventListener("input", function () {

    setDishImage(
        imagePreview,
        dishImageUrl.value.trim()
    );

});


// ========================================
// VALIDATE IMAGE URL
// ========================================

function isValidImageUrl(imageUrl) {

    if (imageUrl === "") {

        return true;

    }

    try {

        const url = new URL(imageUrl);

        return (
            url.protocol === "https:"
            || url.protocol === "http:"
        );

    } catch (error) {

        return false;

    }

}


// ========================================
// SAVE DISH
// ========================================

dishForm.addEventListener("submit", async function (event) {

    event.preventDefault();


    if (!currentUser || !menuReady || savingDish) {

        return;

    }


    hideMessage("dish-form-message");

    hideMessage("menu-message");


    // Retrieve form values
    const name = dishName.value.trim();

    const price = Number(dishPrice.value);

    const cost = Number(dishCost.value);

    const imageUrl = dishImageUrl.value.trim();


    // Validate dish name
    if (name === "" || name.length > 80) {

        showMessage(
            "dish-form-message",
            "Please enter a valid dish name of up to 80 characters.",
            "error"
        );

        return;

    }


    // Validate selling price
    if (
        dishPrice.value.trim() === ""
        || !Number.isFinite(price)
        || price <= 0
    ) {

        showMessage(
            "dish-form-message",
            "Selling price must be greater than zero.",
            "error"
        );

        return;

    }


    // Validate production cost
    if (
        dishCost.value.trim() === ""
        || !Number.isFinite(cost)
        || cost < 0
    ) {

        showMessage(
            "dish-form-message",
            "Please enter a valid production cost.",
            "error"
        );

        return;

    }


    // Validate optional image URL
    if (!isValidImageUrl(imageUrl)) {

        showMessage(
            "dish-form-message",
            "Please enter a valid HTTP or HTTPS image URL.",
            "error"
        );

        return;

    }


    // Prevent duplicate dish names
    const duplicateDish = dishes.find(function (dish) {

        return (
            dish.name.toLowerCase() === name.toLowerCase()
            && dish.id !== editingDishId
        );

    });


    if (duplicateDish) {

        showMessage(
            "dish-form-message",
            "A dish with this name already exists in your menu.",
            "error"
        );

        return;

    }


    // Confirm changes that affect historical orders
    if (editingDishId) {

        const originalDish = dishes.find(function (dish) {

            return dish.id === editingDishId;

        });


        if (
            originalDish
            && (
                originalDish.name !== name
                || originalDish.price !== price
                || originalDish.cost !== cost
            )
        ) {

            const confirmed = confirm(
                "Changing the dish name, price or cost may affect existing orders and historical earnings. Continue?"
            );

            if (!confirmed) {

                return;

            }

        }

    }


    savingDish = true;

    saveDishButton.disabled = true;

    addDishButton.disabled = true;

    emptyAddDishButton.disabled = true;

    cancelDishButton.disabled = true;

    closeDishForm.disabled = true;

    saveDishButton.textContent = "Saving...";


    const isEditing = editingDishId !== null;

    let savedSuccessfully = false;


    try {

        if (isEditing) {

            // Update existing dish
            await updateDish(
                editingDishId,
                name,
                price,
                cost,
                imageUrl
            );

        } else {

            // Create new dish
            await addDish(
                currentUser.uid,
                name,
                price,
                cost,
                imageUrl
            );

        }

        savedSuccessfully = true;


    } catch (error) {

        console.error("Save dish error:", error);

        showMessage(
            "dish-form-message",
            "Unable to save your dish. Please try again.",
            "error"
        );


    } finally {

        savingDish = false;

        saveDishButton.disabled = false;

        addDishButton.disabled = false;

        emptyAddDishButton.disabled = false;

        cancelDishButton.disabled = false;

        closeDishForm.disabled = false;

        saveDishButton.textContent = isEditing
            ? "Save changes"
            : "Add dish";

    }


    // Refresh only after a successful database write
    if (savedSuccessfully) {

        closeForm();

        dishSearch.value = "";

        showMessage(
            "menu-message",
            isEditing
                ? "Dish updated successfully!"
                : "Dish added successfully!",
            "success"
        );


        try {

            await refreshMenu();

        } catch (error) {

            console.error("Menu refresh error:", error);

            menuReady = false;

            addDishButton.disabled = true;

            emptyAddDishButton.disabled = true;

            showMessage(
                "menu-message",
                "Your dish was saved, but the menu could not refresh. Please reload the page.",
                "error"
            );

        }

    }

});
