
// Import Firestore database
import { db } from "./firebase-config.js";

// Import Firestore functions
import {
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    addDoc,
    updateDoc,
    query,
    where,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";


// ========================================
// USER FUNCTIONS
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


// Get a user's profile
export async function getUser(userId) {

    const userRef = doc(db, "users", userId);

    const snapshot = await getDoc(userRef);

    if (snapshot.exists()) {
        return snapshot.data();
    }

    return null;

}


// Update the user's kitchen name
export async function updateStoreName(userId, storeName) {

    const userRef = doc(db, "users", userId);

    await updateDoc(userRef, {
        storeName: storeName
    });

}


// ========================================
// DISH FUNCTIONS
// ========================================


// Get all dishes belonging to a kitchen
export async function getDishes(storeId) {

    const dishesRef = collection(db, "dishes");

    const dishesQuery = query(
        dishesRef,
        where("storeId", "==", storeId)
    );

    const snapshot = await getDocs(dishesQuery);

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

    const dishesRef = collection(db, "dishes");

    const dishRef = await addDoc(dishesRef, {
        storeId: storeId,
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

    const dishRef = doc(db, "dishes", dishId);

    await updateDoc(dishRef, {
        name: name,
        price: price,
        cost: cost,
        imageUrl: imageUrl
    });

}


// ========================================
// ORDER FUNCTIONS
// ========================================


// Create a new order
export async function createOrder(storeId, items) {

    const ordersRef = collection(db, "orders");

    const orderItems = [];

    for (const item of items) {

        orderItems.push({
            name: item.name,
            quantity: item.quantity
        });

    }

    const orderRef = await addDoc(ordersRef, {
        storeId: storeId,
        status: "received",
        createdAt: serverTimestamp(),
        completedAt: null,
        items: orderItems
    });

    return orderRef.id;

}


// Get all orders belonging to a kitchen
export async function getOrders(storeId) {

    const ordersRef = collection(db, "orders");

    const ordersQuery = query(
        ordersRef,
        where("storeId", "==", storeId)
    );

    const snapshot = await getDocs(ordersQuery);

    const orders = [];

    snapshot.forEach(function (document) {

        const order = document.data();

        order.id = document.id;

        orders.push(order);

    });

    return orders;

}


// Mark an order as completed
export async function completeOrder(orderId) {

    const orderRef = doc(db, "orders", orderId);

    await updateDoc(orderRef, {
        status: "completed",
        completedAt: serverTimestamp()
    });

}


// Cancel an active order
export async function cancelOrder(orderId) {

    const orderRef = doc(db, "orders", orderId);

    await updateDoc(orderRef, {
        status: "cancelled",
        completedAt: null
    });

}
