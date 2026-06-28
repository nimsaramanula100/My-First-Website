document.addEventListener('DOMContentLoaded', function () {
    const popupAd = document.getElementById('popup-ad');
    const closeBtn = document.querySelector('.close-btn');
    const adImage = document.getElementById('ad-image');
    const orderNowBtn = document.getElementById('order-now-btn');
    
    // Function to show the popup ad
    function showPopupAd() {
        popupAd.style.display = 'flex';
        document.body.style.overflow = 'hidden'; // Disable scrolling when ad is open
    }
    
    // Function to close the popup ad
    function closePopupAd() {
        popupAd.style.display = 'none';
        document.body.style.overflow = 'auto'; // Re-enable scrolling when ad is closed
    }
    
    // Show the popup ad at a random time between 5 and 15 seconds
    const randomTime = Math.floor(Math.random() * 10000) + 5000;
    setTimeout(showPopupAd, randomTime);
    
    // Close the ad when the close button is clicked
    closeBtn.addEventListener('click', closePopupAd);
    
   

    // Redirect to "Tea Type" page when the "Order Now" button is clicked
    orderNowBtn.addEventListener('click', function () {
        window.location.href = 'tea type.html';
    });
});
