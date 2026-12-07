$(function () {


  /* Toggle Menu */

  $(document).on('click', '.toggle-action-btn', function () {
    // $('.toggle-action-btn').on('click',function(){
    $('.search-box').removeClass('view-popup');
    if ($(window).width() <= 767) {
      $('.primary-menu').toggleClass('showing');
    }
  });
  /* Toggle Menu End*/



  $(function () {
    if ($(window).width() <= 767) {
      $('.btn-icon-option').on('click', function () {
        $(this).parents('.have-child').find('.sub-child-menu').toggleClass('previewMenu abs');
      });
    }
  });
  if ($(window).width() <= 767) {
    $('.btn-icon-option').on('click', function () {
      $(this).parents('.have-child').find('.sub-child-menu').toggleClass('previewMenu abs');
    });
  }



  $('.btn-trash-action').click(function () {

    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, delete it!"
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({
          title: "Deleted!",
          text: "Your file has been deleted.",
          icon: "success"
        });
      }
    });
  });





  //Image Remove
  $(function () {
    $('.btn-trash-action-image').click(function () {

      Swal.fire({
        title: "Are you sure?",
        text: "You won't be able to revert this!",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        confirmButtonText: "Yes, delete it!"
      }).then((result) => {
        if (result.isConfirmed) {
          Swal.fire({
            title: "Deleted!",
            text: "Your file has been deleted.",
            icon: "success"
          });
          $('.uploadFileImgStoreLogo').attr('src', '../images/new-ui-image/uploadfile-placeholder.png');
          $('.btn-trash-action-image').hide();
        }
      });
    });
  });
  // Image Preview 
  $('.btn-trash-action-image').hide();
  $(document).on('change', "#StorelogoImage", function () {
    imagePreview(this);

  });

  function imagePreview(input) {
    //Check if there is a file that has been selected
    if (input.files && input.files[0]) {
      var reader = new FileReader();

      reader.onload = function (e) {
        $('.uploadFileImgStoreLogo').attr('src', e.target.result);
        $('.btn-trash-action-image').show();
      }

      reader.readAsDataURL(input.files[0]);
    }
  }



  // AOS.init({
  //   duration: 1000,
  // });

});


// script.js
$(function () {
  let currentIndex = 0;
  const $slider = $('.video-slider');
  const $videoPopup = $('#video-popup');
  const $popupIframe = $('#popup-iframe');
  const $nextVideos = $('#next-videos');
  let cardsToShow;

  function updateCardsToShow() {
    if ($(window).width() < 480) {
      cardsToShow = 1;
    } else if ($(window).width() < 768) {
      cardsToShow = 2;
    } else if ($(window).width() < 1200) {
      cardsToShow = 3;
    } else {
      cardsToShow = 4;
    }
  }

  function updateSlider() {
    const offset = -currentIndex * (100 / cardsToShow);
    $slider.css('transform', `translateX(${offset}%)`);
  }

  function updateNextVideos() {
    $nextVideos.empty();
    const totalCards = $('.video-card').length;
    const endIndex = Math.min(currentIndex + cardsToShow + 1, totalCards);
    for (let i = currentIndex + 1; i < endIndex; i++) {
      const $videoCard = $('.video-card').eq(i);
      const thumbnail = $videoCard.find('img').attr('src');
      const videoSrc = $videoCard.data('video');
      $nextVideos.append(`<img loading="lazy" src="${thumbnail}" data-video="${videoSrc}" class="next-thumbnail" alt="Next Video Thumbnail">`);
    }
  }

  $('.next').on('click', function () {
    const totalCards = $('.video-card').length;
    if (currentIndex < totalCards - cardsToShow) {
      currentIndex++;
      updateSlider();
      updateNextVideos();
    }
  });

  $('.prev').on('click', function () {
    if (currentIndex > 0) {
      currentIndex--;
      updateSlider();
      updateNextVideos();
    }
  });

  $('.video-card').on('click', function () {
    const videoSrc = $(this).data('video');
    currentIndex = $(this).data('index');
    updateSlider();
    updateNextVideos();
    $popupIframe.attr('src', videoSrc);
    $videoPopup.fadeIn();
  });

  $('.close-video-popup').on('click', function () {
    $popupIframe.attr('src', ''); // Stop the video by clearing the src
    $videoPopup.fadeOut();
  });

  $videoPopup.on('click', function (e) {
    if ($(e.target).closest('.video-content').length === 0) {
      $popupIframe.attr('src', ''); // Stop the video by clearing the src
      $videoPopup.fadeOut();
    }
  });

  $nextVideos.on('click', '.next-thumbnail', function () {
    const videoSrc = $(this).data('video');
    $popupIframe.attr('src', videoSrc);
  });

  // Initialize
  updateCardsToShow();
  updateSlider();
  updateNextVideos();

  // Adjust slider on window resize
  $(function () {
    updateCardsToShow();
    updateSlider();
  });
});

//Image slider
$(function () {
  let currentIndex = 0;
  const $slider = $('.image-slider');
  const $imagePopup = $('#image-popup');
  const $popupImage = $('#popup-image');
  const $nextImages = $('#next-images');
  const totalCards = $('.image-card').length;
  let cardsToShow;

  function updateCardsToShow() {
    if ($(window).width() < 480) {
      cardsToShow = 1;
    } else if ($(window).width() < 768) {
      cardsToShow = 2;
    } else if ($(window).width() < 1200) {
      cardsToShow = 3;
    } else {
      cardsToShow = 4;
    }
  }

  function updateSlider() {
    const offset = -currentIndex * (100 / cardsToShow);
    $slider.css('transform', `translateX(${offset}%)`);
  }

  function updateNextImages() {
    $nextImages.empty();
    const endIndex = Math.min(currentIndex + cardsToShow + 1, totalCards);
    for (let i = currentIndex + 1; i < endIndex; i++) {
      const $thumbnail = $('.image-card').eq(i).find('img').clone();
      $thumbnail.addClass('next-thumbnail').attr('attr.data-index', i);
      $nextImages.append($thumbnail);
    }
  }

  $('.images-nxt').on('click', function () {
    console.log('currentIndex < totalCards - cardsToShow', currentIndex < totalCards - cardsToShow)
    if (currentIndex < totalCards - cardsToShow) {
      currentIndex++;
      updateSlider();
      updateNextImages();
    }
  });

  $('.images-prev').on('click', function () {
    if (currentIndex > 0) {
      currentIndex--;
      updateSlider();
      updateNextImages();
    }
  });

  $('.image-card').on('click', function () {
    const imageSrc = $(this).find('img').attr('src');
    currentIndex = $(this).data('index');
    updateSlider();
    updateNextImages();
    $popupImage.attr('src', imageSrc);
    $imagePopup.fadeIn();
  });

  $('.close-video-popupImage').on('click', function () {
    $imagePopup.fadeOut();
  });

  $imagePopup.on('click', function (e) {
    if ($(e.target).closest('.image-content').length === 0) {
      $imagePopup.fadeOut();
    }
  });

  $nextImages.on('click', '.next-thumbnail', function () {
    const imageSrc = $(this).attr('src');
    const index = $(this).data('index');
    $popupImage.attr('src', imageSrc);
    currentIndex = index;
    updateNextImages();
  });

  // Initialize
  updateCardsToShow();
  updateSlider();
  updateNextImages();

  // Adjust slider on window resize
  $(function () {
    updateCardsToShow();
    updateSlider();
  });
});

$(function () {

  var initialSrc = $('.defaultViewBigTileImg').attr('src');
  $('.defaultViewBigTileImg--box').css('background-image', 'url(' + initialSrc + ')');

  $('.defaultViewBigTileImg').on('load', function () {
    var newSrc = $(this).attr('src');
    $('.defaultViewBigTileImg--box').css('background-image', 'url(' + newSrc + ')');
  });
});



// indicators Js

$(function () {
  var $cards = $('.ar-wl-card');
  var totalCards = $cards.length;
  var visibleCards = 2.2;
  var cardHeight = 105 / visibleCards;
  var cardWidth = 100; // Full width for horizontal view
  var currentIndex = 0;
  var intervalTime = 8000;
  var autoSlideInterval;
  var scrolling = false;

  // Create indicators
  function createIndicators() {
    var $indicators = $('.slider-indicators');
    $indicators.empty();
    for (var i = 0; i < totalCards; i++) {
      var $indicator = $('<span>')
        .addClass('slider-indicator')
        .attr('data-index', i);
      $indicators.append($indicator);
    }
    updateIndicators(currentIndex);
  }

  function updateIndicators(index) {
    $('.slider-indicator').removeClass('active');
    $('.slider-indicator').eq(index).addClass('active');
  }

  function showCard(index, isHorizontal) {
    scrolling = true;
    $cards.each(function (i) {
      if (isHorizontal) {
        $(this).css('left', ((i - index) * cardWidth) + '%');
      } else {
        $(this).css('top', ((i - index) * cardHeight) + '%');
      }
    });
    setTimeout(() => { scrolling = false; }, 500);
    updateIndicators(index); // Update indicators
  }

  function nextCard(isHorizontal) {
    if (currentIndex < totalCards - visibleCards) {
      currentIndex = (currentIndex + 1) % totalCards;
      showCard(currentIndex, isHorizontal);
      selectCard(currentIndex);
    } else {
      stopAutoSlide();
    }
  }

  function prevCard(isHorizontal) {
    if (currentIndex > 0) {
      currentIndex = (currentIndex - 1 + totalCards) % totalCards;
      showCard(currentIndex, isHorizontal);
      selectCard(currentIndex);
    }
  }

  function startAutoSlide(isHorizontal) {
    autoSlideInterval = setInterval(() => nextCard(isHorizontal), intervalTime);
  }

  function stopAutoSlide() {
    clearInterval(autoSlideInterval);
  }

  function selectCard(index) {
    $cards.removeClass('selected-card');
    $cards.eq(index).addClass('selected-card');
  }

  function adjustLayout() {
    var windowWidth = $(window).width();
    var isHorizontal = windowWidth <= 768;

    if (isHorizontal) {
      $cards.css({
        position: 'absolute',
        top: '0',
        width: '100%',
        height: 'auto',
        transition: 'left 0.5s ease'
      });
    } else {
      $cards.css({
        position: 'absolute',
        left: '0',
        width: '100%',
        transition: 'top 0.5s ease'
      });
    }

    showCard(currentIndex, isHorizontal);
    startAutoSlide(isHorizontal);
  }

  $(window).resize(adjustLayout);

  $(document).on('keydown', function (event) {
    if (scrolling) return;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      stopAutoSlide();
      nextCard($(window).width() <= 768);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      stopAutoSlide();
      prevCard($(window).width() <= 768);
    }
    startAutoSlide($(window).width() <= 768);
  });

  $cards.click(function () {
    var index = $(this).index();
    currentIndex = index;
    showCard(currentIndex, $(window).width() <= 768);
    selectCard(currentIndex);
    stopAutoSlide();
    startAutoSlide($(window).width() <= 768);
  });

  // Indicator click event
$('.slider-indicators').on('click', '.slider-indicator', function () {
    var index = $(this).data('index');
    if (index !== currentIndex) {
        currentIndex = index;
        showCard(currentIndex, $(window).width() <= 768);
        selectCard(currentIndex);
        stopAutoSlide();
        startAutoSlide($(window).width() <= 768);
    }
});


  createIndicators();
  adjustLayout(); // Adjust layout on load
  selectCard(currentIndex);
});
