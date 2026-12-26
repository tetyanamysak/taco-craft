const buttons = document.querySelectorAll(".ingredient-buttons button");
const container = document.getElementById("recipeContainer");

const cartToggle = document.getElementById("cartToggle");
const cartPanel = document.getElementById("cartPanel");
const cartOverlay = document.getElementById("cartOverlay");
const cartItemsEl = document.getElementById("cartItems");
const cartTotalEl = document.getElementById("cartTotal");
const cartCountEl = document.getElementById("cartCount");
const closeCartBtn = document.getElementById("closeCart");
const checkoutBtn = document.getElementById("checkoutBtn"); // NEW

let cart = [];

const EXTRAS = [
  { name: "Onion", price: 0.5 },
  { name: "Bacon", price: 1 },
  { name: "Sour cream", price: 0.75 },
];

buttons.forEach((btn) => {
  btn.addEventListener("click", async () => {
    const choice = btn.dataset.choice;

    const res = await fetch(`/api/recipe?choice=${choice}`);
    const recipe = await res.json();

    if (!res.ok || !recipe) {
      alert("Sorry, that recipe isn't available yet!");
      return;
    }

    renderRecipe(recipe);
  });
});

function renderRecipe(recipe) {
  container.innerHTML = `
    <h2 id="recipeTitle">${recipe.name}</h2>
    <p id="recipePrice">$${recipe.price.toFixed(2)}</p>

    <button id="ingredientsButton">Show Ingredients</button>
    <button id="addToCartButton">Add to Cart</button>


    <div id="overlay">
      <div id="ingredientsDiv">
        <ul id="ingredientsList">
          <li>${recipe.ingredients.protein.name}, ${recipe.ingredients.protein.preparation}</li>
          <li>${recipe.ingredients.salsa.name}</li>
          ${recipe.ingredients.toppings
            .map((t) => `<li>${t.quantity} of ${t.name}</li>`)
            .join("")}
        </ul>
        <div class="extras">
          <p>Add extras:</p>
          ${EXTRAS.map(
            (e, i) => `
            <div class="extra-row">
              <span>${e.name} +$${e.price.toFixed(2)}</span>
              <div class="qty">
                <button type="button" data-extra="${i}" data-step="-1">−</button>
                <span id="extraQty${i}">0</span>
                <button type="button" data-extra="${i}" data-step="1">+</button>
              </div>
            </div>`
          ).join("")}
        </div>
      </div>
    </div>
  `;

  const ingredientsButton = document.getElementById("ingredientsButton");
  const addToCartButton = document.getElementById("addToCartButton");
  const overlay = document.getElementById("overlay");
  const popup = document.getElementById("ingredientsDiv");

  ingredientsButton.addEventListener("click", () => {
    overlay.classList.add("active");
  });

  overlay.addEventListener("click", () => {
    overlay.classList.remove("active");
  });

  popup.addEventListener("click", (e) => {
    e.stopPropagation();
  });

  const priceEl = document.getElementById("recipePrice");
  const counts = EXTRAS.map(() => 0);

  function buildOrder() {
    const names = [];
    let price = recipe.price;

    EXTRAS.forEach((e, i) => {
      if (counts[i] === 0) return;
      names.push(counts[i] > 1 ? `${e.name} x${counts[i]}` : e.name);
      price += e.price * counts[i];
    });

    return {
      id: [recipe.choice, ...names].join("-"),
      name: names.length ? `${recipe.name} (+ ${names.join(", ")})` : recipe.name,
      price,
    };
  }

  container.querySelectorAll("[data-extra]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = Number(btn.dataset.extra);
      counts[i] = Math.max(0, counts[i] + Number(btn.dataset.step));
      document.getElementById(`extraQty${i}`).textContent = counts[i];
      priceEl.textContent = `$${buildOrder().price.toFixed(2)}`;
    });
  });

  addToCartButton.addEventListener("click", () => {
    addToCart(buildOrder());
  });
}

function addToCart(recipe) {
  const existing = cart.find((item) => item.id === recipe.id);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: recipe.id,
      name: recipe.name,
      price: recipe.price,
      qty: 1,
    });
  }

  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter((item) => String(item.id) !== id);
  renderCart();
}

function calculateTotal() {
  return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}

function changeQty(id, step) {
  const item = cart.find((i) => String(i.id) === id);
  item.qty += step;
  if (item.qty < 1) return removeFromCart(id);
  renderCart();
}

function renderCart() {
  cartItemsEl.innerHTML = cart
    .map(
      (item) => `
      <li>
        <span>${item.name} — $${(item.price * item.qty).toFixed(2)}</span>
        <div class="qty">
          <button data-id="${item.id}" data-step="-1">−</button>
          <span>${item.qty}</span>
          <button data-id="${item.id}" data-step="1">+</button>
          <button class="remove-item" data-id="${item.id}">✕</button>
        </div>
      </li>`
    )
    .join("");

  cartTotalEl.textContent = `Total: $${calculateTotal().toFixed(2)}`;
  cartCountEl.textContent = cart.reduce((sum, item) => sum + item.qty, 0);

  cartItemsEl.querySelectorAll("[data-step]").forEach((btn) => {
    btn.addEventListener("click", () => changeQty(btn.dataset.id, Number(btn.dataset.step)));
  });

  cartItemsEl.querySelectorAll(".remove-item").forEach((btn) => {
    btn.addEventListener("click", () => removeFromCart(btn.dataset.id));
  });
}


cartToggle.addEventListener("click", () => {
  cartPanel.classList.add("active");
  cartOverlay.classList.add("active");
});

closeCartBtn.addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

function closeCart() {
  cartPanel.classList.remove("active");
  cartOverlay.classList.remove("active");
}

checkoutBtn.addEventListener("click", () => {
  if (cart.length === 0) {
    alert("Your cart is empty! Add some tacos first 🌮");
    return;
  }

  const total = calculateTotal();
  alert(`Thank you for your order! 🌮\nTotal: $${total.toFixed(2)}\n\n(This is a demo no real payment was processed.)`); // NEW

  cart = [];
  renderCart();
  closeCart();
});