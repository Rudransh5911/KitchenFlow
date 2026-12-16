
// Import Firebase configuration
import { auth, db } from "./firebase-config.js";

// Import Firestore functions
import {
    collection,
    doc,
    setDoc,
    getDoc,
    getDocs,
    addDoc,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";


// ========================================
// AUTHENTICATED USER
// ========================================

function getCurrentUserId() {

    const user = auth.currentUser;

    if (!user) {

        throw new Error("User is not authenticated.");

    }

    return user.uid;

}


// ========================================
// USERS
// ========================================

// Create a new user profile
export async function createUser(userId, name, email) {

    const userRef = doc(db, "users", userId);

    await setDoc(userRef, {
        name: name,
        storeName: "",
        email: email
    });

}


// Retrieve a user profile
export async function getUser(userId) {

    const userRef = doc(db, "users", userId);

    const userSnapshot = await getDoc(userRef);

    if (userSnapshot.exists()) {

        return userSnapshot.data();

    }

    return null;

}


// Update kitchen name
export async function updateStoreName(userId, storeName) {

    const userRef = doc(db, "users", userId);

    await updateDoc(userRef, {
        storeName: storeName
    });

}


// ========================================
// DISHES
// ========================================

// Retrieve dishes belonging to a user
export async function getDishes(storeId) {

    const dishesRef = collection(
        db,
        "users",
        storeId,
        "dishes"
    );

    const snapshot = await getDocs(dishesRef);

    const dishes = [];

    snapshot.forEach(function (document) {

        const dish = document.data();

        dish.id = document.id;

        dishes.push(dish);

    });

    return dishes;

}


// Add a new dish
export async function addDish(
    storeId,
    name,
    price,
    cost,
    imageUrl = ""
) {

    const dishesRef = collection(
        db,
        "users",
        storeId,
        "dishes"
    );

    const dishRef = await addDoc(dishesRef, {
        name: name,
        price: price,
        cost: cost,
        imageUrl: imageUrl
    });

    return dishRef.id;

}


// Update an existing dish
export async function updateDish(
    dishId,
    name,
    price,
    cost,
    imageUrl = ""
) {

    const userId = getCurrentUserId();

    const dishRef = doc(
        db,
        "users",
        userId,
        "dishes",
        dishId
    );

    await updateDoc(dishRef, {
        name: name,
        price: price,
        cost: cost,
        imageUrl: imageUrl
    });

}


// ========================================
// ORDERS
// ========================================

// Retrieve orders belonging to a user
export async function getOrders(storeId) {

    const ordersRef = collection(
        db,
        "users",
        storeId,
        "orders"
    );

    const snapshot = await getDocs(ordersRef);

    const orders = [];

    snapshot.forEach(function (document) {

        const order = document.data();

        order.id = document.id;

        orders.push(order);

    });

    return orders;

}


// Create a new order
export async function createOrder(storeId, items) {

    const ordersRef = collection(
        db,
        "users",
        storeId,
        "orders"
    );

    const orderItems = [];

    for (const item of items) {

        orderItems.push({
            name: item.name,
            quantity: item.quantity
        });

    }

    const orderRef = await addDoc(ordersRef, {
        status: "received",
        createdAt: serverTimestamp(),
        completedAt: null,
        items: orderItems
    });

    return orderRef.id;

}


// Complete an existing order
export async function completeOrder(orderId) {

    const userId = getCurrentUserId();

    const orderRef = doc(
        db,
        "users",
        userId,
        "orders",
        orderId
    );

    await updateDoc(orderRef, {
        status: "completed",
        completedAt: serverTimestamp()
    });

}


// Cancel an existing order
export async function cancelOrder(orderId) {

    const userId = getCurrentUserId();

    const orderRef = doc(
        db,
        "users",
        userId,
        "orders",
        orderId
    );

    await updateDoc(orderRef, {
        status: "cancelled",
        completedAt: null
    });

}
