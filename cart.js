document.addEventListener("DOMContentLoaded", () => {
    const addToCartButtons = document.querySelectorAll(".add-to-cart");
    const totalPriceElement = document.getElementById("total-price");

    let totalPrice = 0;

    addToCartButtons.forEach(button => {
        button.addEventListener("click", () => {
            const productElement = button.parentElement;
            const productPrice = parseFloat(productElement.getAttribute("data-price"));
            totalPrice += productPrice;
            totalPriceElement.textContent = totalPrice.toFixed(2);
        });
    });
});
