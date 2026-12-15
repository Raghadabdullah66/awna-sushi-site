(() => {
  const flag = new URLSearchParams(location.search).get("wallet");
  const testing=flag==="test"||flag==="return";
  if(testing && location.origin==="https://raghadabdullah66.github.io" && !window.awnaWalletSandbox){
    const publicKey="sb_publishable_6ujIDXQJTaYnGiHZKKoNQg_C_61OTQS";
    window.awnaWalletSandbox={functions:{invoke:async(_, {body})=>{
      const items=body.items?.map(({id,variantId,quantity})=>({id,variantId,quantity}));
      const r=await fetch("https://xostmahldolagyvxnpnc.supabase.co/functions/v1/wallet",{method:"POST",headers:{"content-type":"application/json",apikey:publicKey,Authorization:"Bearer "+publicKey},body:JSON.stringify({...body,items}),signal:AbortSignal.timeout(20000)});
      return r.ok?{data:await r.json()}:{error:{context:r}};
    }}};
  }
  if(flag==="return")history.replaceState(null,"",location.pathname+"?wallet=test");
  window.awnaWalletPayment = (dialog, lines) => {
    const en = document.documentElement.lang === "en";
    const t = (ar, eng) => en ? eng : ar;
    const panel = document.createElement("section");
    panel.className="pay-box";
    panel.innerHTML='<h3></h3><div class="pay-brands" dir="ltr"><span>Visa</span><span>Apple Pay</span><span>Google Pay</span></div><p role="status"></p><button type="button"></button><div class="wallet-host"></div>';
    panel.querySelector("h3").textContent=t("طريقة الدفع","Payment method");
    dialog.querySelector("form").append(panel);
    const info = panel.querySelector("p"),
      button = panel.querySelector("button"),
      mount = panel.querySelector(".wallet-host");
    if (!["test","return"].includes(flag) && location.hostname!=="127.0.0.1" && location.hostname!=="localhost"){
      info.textContent=t("الدفع الإلكتروني قيد التجهيز. تواصلي معنا عبر واتساب للطلب.","Online payment is coming soon. Contact us on WhatsApp to order.");
      button.textContent=t("متابعة الطلب في واتساب","Continue on WhatsApp");
      button.onclick=()=>{
        const items=lines();if(!items.length)return;
        const message=t("مرحبًا، أود طلب","Hello, I would like to order")+"\n"+items.map(i=>i.quantity+" × "+i.name+(i.note?" ("+i.note+")":"")).join("\n");
        window.open("https://wa.me/971521838399?text="+encodeURIComponent(message),"_blank","noopener,noreferrer");
      };
      dialog.addEventListener("cartchange",()=>{button.disabled=!lines().length});
      return;
    }
    const key = location.pathname.endsWith("/menu.html")?"awna-menu-test":"awna-wallet-test";
    const warning = t(
      "تجربة فقط، لن يُرسل الطلب للمطبخ",
      "Test only, no kitchen order",
    );
    info.textContent = warning;
    let express, card;
    function clearFields(){
      pay.hidden=true;
      if(card){card.destroy();card=null}
      if(express){express.destroy();express=null}
    }
const cardArea=document.createElement("div");
cardArea.dir="ltr";
const pay=document.createElement("button");
pay.type="button"; pay.hidden=true;
pay.style.cssText="margin-top:14px";
panel.append(cardArea,pay);
    function label() {
      button.textContent = localStorage.getItem(key)
        ? t("تحقق من الدفع", "Check payment")
        : t("الدفع بالبطاقة أو المحفظة", "Pay by card or wallet");
    }
    label();
    let revision=0, completed=null;
    dialog.addEventListener("cartchange",()=>{
      dialog.querySelector(".checkout-message").textContent="";
      revision++;
      clearFields();
      const same=completed && completed.items===JSON.stringify(lines().map(i=>[i.id,i.variantId,i.quantity]));
      button.hidden=!!same;
      info.textContent=same?completed.message:warning;
      panel.hidden=!lines().length&&!localStorage.getItem(key);
      if(panel.hidden)dialog.querySelector(".checkout-message").textContent=t("السلة فارغة","Your cart is empty");
    });
    async function run() {
      if (button.disabled || button.hidden) return;
      const current=revision;
      let saved = localStorage.getItem(key);const items=lines();
      if (!saved && !items.length) {
        info.textContent = t("أضف صنفًا أولاً", "Add an item first");
        return;
      }
      const fingerprint=JSON.stringify(items.map(i=>[i.id,i.variantId,i.quantity]));
      const changed=saved&&localStorage.getItem(key+"-cart")!==fingerprint;
      if(changed&&items.length){saved=null;}
      const guest = saved || crypto.randomUUID();
      if(!saved)localStorage.setItem(key+"-cart",fingerprint);
      localStorage.setItem(key, guest);
      button.disabled = true;
      clearFields();
      express = null;
      info.textContent = t("جارٍ التحقق…", "Checking…");
      try {
        const client=window.awnaWalletSandbox || (["localhost","127.0.0.1"].includes(location.hostname)?window.awnaSupabase:null);
        if(!client)throw Error("Sandbox required");
        const { data, error } = await client.functions.invoke(
          "wallet",
          {
            body: {
              guest,
              items: saved ? undefined : items,
              action: saved ? "status" : "create",
            },
          },
        );
        if (error) {
          if ([404, 422].includes(error.context?.status)) {
            localStorage.removeItem(key);
          }
          throw error;
        }
        const summary = warning + " · #" + data.number + " · " +
          (data.amount / 100).toFixed(2) + " AED · ";
        const labels = {
          paid: t("نجح الدفع التجريبي", "Test successful"),
          canceled: t("أُلغي الدفع", "Canceled"),
          pending: t("بانتظار الدفع", "Pending"),
        };
        info.textContent = summary +
          (labels[data.state] || t("غير مؤكد", "Unconfirmed"));
        if (["paid", "canceled"].includes(data.state)) {
          if(data.state==="paid"){completed={items:localStorage.getItem(key+"-cart"),message:info.textContent};button.hidden=true;}
          localStorage.removeItem(key);
          return;
        }
        if (current!==revision || (!items.length && changed)) {
          info.textContent=summary+t("هذه محاولة سابقة. أعيدي السلة إلى أصنافها وكمياتها السابقة لمتابعتها.","Previous checkout. Restore the original items and quantities to resume.");
          return;
        }
        if(dialog.querySelector(".cart-total strong") && items.length && Math.round(Number.parseFloat(dialog.querySelector(".cart-total strong").textContent)*100)!==data.amount){
          info.textContent=t("السعر تغيّر. حدّثي المنيو قبل المتابعة.","Price changed. Refresh menu before continuing.");
          return;
        }
        if (!data.clientSecret || data.state!=="pending") return;
if (!data.key?.startsWith("pk_test_")) throw Error("Test mode required");
        if (!window.Stripe) {
          await new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://js.stripe.com/endive/stripe.js";
            script.onload = resolve;
            script.onerror = reject;
            document.head.append(script);
          });
        }
        if(current!==revision)return;
        const stripe = window.Stripe(data.key);
        const elements = stripe.elements({ clientSecret: data.clientSecret });
        express = elements.create("expressCheckout", {
          paymentMethods: {
            applePay: "auto",
            googlePay: "auto",
            link: "never",
            paypal: "never",
            amazonPay: "never",
            klarna: "never",
          },
        });
        express.on("ready", ({ availablePaymentMethods: m }) => {
          if (current===revision && !m?.applePay && !m?.googlePay) {
            info.textContent = summary +
              t(
                "يمكنك استخدام بطاقة اختبار Visa",
                "Use a Visa test card",
              );
          }
        });
        const confirm = async () => {
if(button.disabled||current!==revision||localStorage.getItem(key)!==guest)return;
pay.disabled=true;
          button.disabled = true;
          try {
            const { error } = await stripe.confirmPayment({
              elements,
              confirmParams: {
                return_url: location.origin + location.pathname +
                  "?wallet=return",
              },
              redirect: "if_required",
            });
            if(error){
              info.textContent=summary+(error.code==="card_declined"?t("رُفضت البطاقة التجريبية. جرّبي بطاقة اختبار أخرى.","Test card declined. Try a different test card."):t("لم يتم تأكيد الدفع. راجعي البيانات أو تحققي من الحالة.","Payment not confirmed. Check details or status."));
              button.disabled=false;pay.disabled=false;return;
            }
            button.disabled = false;
            await run();
          } catch {
            info.textContent = summary +
              t(
                "تعذر التأكيد، تحقق من الحالة",
                "Unable to confirm. Check status",
              );
            button.disabled = false;
            pay.disabled=false;
          }
        };
        express.on("confirm",confirm);
        card=elements.create("payment",{wallets:{applePay:"never",googlePay:"never"},paymentMethodOrder:["card"]});
        pay.textContent=t("تأكيد الدفع التجريبي","Confirm test payment")+" · "+(data.amount/100).toFixed(2)+" AED";
        pay.onclick=confirm;
        card.on("ready",()=>{pay.disabled=false;pay.hidden=false});
        card.on("loaderror",()=>{pay.hidden=true;info.textContent=t("تعذر تحميل نموذج البطاقة","Card form unavailable")});
        card.mount(cardArea);
        express.mount(mount);
      } catch {
        info.textContent = t(
          "الدفع التجريبي غير متاح حاليًا",
          "Test checkout unavailable",
        );
      } finally {
        button.disabled = false;
        label();
      }
    }
    button.onclick = () =>
      navigator.locks
        ? navigator.locks.request(
          key,
          { ifAvailable: true },
          (lock) => lock && run(),
        )
        : run();
    if (flag === "return" || flag === "cancel") {
      dialog.showModal();
      if (localStorage.getItem(key)) run();
    }
  };
})();
