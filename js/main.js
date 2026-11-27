import { initTemple, playTempleOpening } from "./temple.js";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const $ = (s)=>document.querySelector(s);
const invitation=$("#invitation"), opening=$("#opening");
let introOpened=false;
const webglAvailable=await initTemple();

function revealInvitation(){
  if(introOpened)return; introOpened=true;
  const reveal=()=>{opening.classList.add("opening-complete");invitation.hidden=false;invitation.classList.add("visible");invitation.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});};
  if(webglAvailable && window.gsap) playTempleOpening(reveal); else reveal();
}
$("#openInvitation").addEventListener("click",revealInvitation);
$("#skipOpening").addEventListener("click",revealInvitation);

// Asia/Kolkata wedding countdown: 28 Jan 2027 at 9:00 PM IST (Hastmelap).
const weddingTime=Date.parse("2027-01-28T21:00:00+05:30");
function updateCountdown(){
  const remaining=Math.max(0,weddingTime-Date.now());
  const days=Math.floor(remaining/86400000),hours=Math.floor(remaining%86400000/3600000),minutes=Math.floor(remaining%3600000/60000),seconds=Math.floor(remaining%60000/1000);
  $("#days").textContent=String(days);$("#hours").textContent=String(hours).padStart(2,"0");$("#minutes").textContent=String(minutes).padStart(2,"0");$("#seconds").textContent=String(seconds).padStart(2,"0");
  if(remaining===0)document.querySelector(".countdown").setAttribute("aria-label","The wedding day has arrived");
}
updateCountdown();setInterval(updateCountdown,1000);

// Music is deliberately user-initiated. Add a licensed/original MP3 at assets/audio/instrumental.mp3.
const audio=$("#weddingMusic"),musicButton=$("#musicToggle"),volume=$("#musicVolume");
musicButton.addEventListener("click",async()=>{
  if(audio.paused){try{await audio.play();musicButton.textContent="Ⅱ";musicButton.setAttribute("aria-label","Pause background music");}catch(e){musicButton.textContent="♫";alert("Add your licensed instrumental MP3 to assets/audio/instrumental.mp3, then try again.");}}
  else{audio.pause();musicButton.textContent="♫";musicButton.setAttribute("aria-label","Play background music");}
});
volume.addEventListener("input",()=>audio.volume=Number(volume.value));audio.volume=Number(volume.value);

// RSVP: secure submission requires configured Supabase project and the SQL in supabase/schema.sql.
$("#rsvpForm").addEventListener("submit",async(e)=>{
  e.preventDefault();const status=$("#rsvpStatus"),form=e.currentTarget,button=form.querySelector("button[type=submit]");
  if(!SUPABASE_URL||!SUPABASE_ANON_KEY){status.textContent="RSVP database is not connected yet. Please contact the hosts directly to confirm attendance.";return;}
  const data=Object.fromEntries(new FormData(form).entries());
  data.guest_count=Number(data.guest_count);
  if(!Number.isInteger(data.guest_count)||data.guest_count<1||data.guest_count>20){status.textContent="Please enter a guest count between 1 and 20.";return;}
  button.disabled=true;status.textContent="Sending your response…";
  try{
    const response=await fetch(`${SUPABASE_URL}/rest/v1/wedding_rsvps`,{
      method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_ANON_KEY,"Authorization":`Bearer ${SUPABASE_ANON_KEY}`,"Prefer":"return=minimal"},
      body:JSON.stringify({guest_name:String(data.guest_name).trim(),contact_number:String(data.contact_number||"").trim()||null,attendance_status:data.attendance_status,guest_count:data.guest_count,wishes_message:String(data.wishes_message||"").trim()||null})
    });
    if(!response.ok)throw new Error("RSVP submission failed");
    status.textContent="Thank you! Your RSVP has been received.";form.reset();
  }catch(err){status.textContent="We couldn't submit your RSVP. Please try again later or contact the hosts.";}
  finally{button.disabled=false;}
});

$("#shareWhatsApp").addEventListener("click",()=>{
  const shareText="Akhil & Dr. Pooja invite you to celebrate their wedding on Thursday, 28 January 2027. We look forward to celebrating with you!";
  const url=location.href;
  window.open(`https://wa.me/?text=${encodeURIComponent(shareText+" "+url)}`,"_blank","noopener,noreferrer");
});
