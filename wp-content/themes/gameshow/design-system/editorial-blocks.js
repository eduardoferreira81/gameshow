document.addEventListener('click',event=>{
 const button=event.target.closest('[data-video-embed]');
 if(!button)return;
 const src=button.dataset.videoEmbed;
 if(!/^https:\/\/(?:www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}|player\.vimeo\.com\/video\/\d{1,12})$/.test(src))return;
 const frame=document.createElement('iframe');
 frame.src=src;frame.title=button.textContent;frame.allowFullscreen=true;
 frame.referrerPolicy='strict-origin-when-cross-origin';
 button.replaceWith(frame);
});
