/**
 * Starter policy text for the footer links. Plain, marketplace-specific wording that
 * the owner should review with their own adviser before launch.
 */
export const POLICIES: Record<string, { title: string; updated: string; sections: [string, string][] }> = {
  refund: {
    title: "Refund Policy",
    updated: "23 December 2026",
    sections: [
      ["Who sells what you buy", "myMaket is a marketplace. Each product is sold by an independent store, whose name is shown on the product page and at the top of your WhatsApp order. You order and pay the store directly, so refunds are agreed between you and that store."],
      ["Before you pay", "Confirm the item, price, delivery and the store's return terms in your WhatsApp chat before paying. Keep the chat: it's your record of the order."],
      ["Physical items", "If an item arrives damaged, faulty or not as described, message the store in your WhatsApp chat within 7 days of delivery, with photos. The store should offer a replacement, repair or refund."],
      ["Downloads and courses", "Digital files can't be returned, so they're refundable only if the file is faulty, missing or very different from the description. Tell the store in your chat and give them a chance to fix it first."],
      ["Events and services", "Tickets and booked sessions follow the store's own cancellation terms shown on the product page. If an event is cancelled, the store should refund you in full."],
      ["How refunds are paid", "Because you paid the store directly, the store pays any refund back to you, usually by the same method you paid with (for example mobile money). myMaket doesn't hold your money and can't send refunds itself."],
      ["If a store doesn't help", "If a store doesn't respond within 3 business days or won't resolve a genuine problem, report it to myMaket using the details in the footer. Include the store name and screenshots of your chat. We can warn, suspend or remove stores that don't treat buyers fairly."],
    ],
  },
  shipping: {
    title: "Shipping Policy",
    updated: "23 December 2026",
    sections: [
      ["Who delivers your order", "Each store delivers its own products, so items from different stores arrive separately. You agree the delivery fee, method and timing with the store in your WhatsApp chat."],
      ["When it's sent", "Stores aim to send orders within 3 business days of payment unless the product page or chat says otherwise (for example, made-to-order items)."],
      ["Where stores deliver", "Most stores deliver within their own country; some offer pick-up points or regional delivery. Ask the store in your chat before paying."],
      ["Digital products", "Stores send downloads, course access and tickets to you in your WhatsApp chat (or by email if you agree that) once you've paid."],
      ["Problems with delivery", "If your order hasn't arrived when agreed, message the store in your chat. If the store doesn't respond, report it to myMaket using the details in the footer."],
    ],
  },
  terms: {
    title: "Terms & Conditions",
    updated: "29 October 2026",
    sections: [
      ["About these terms", "These terms apply when you browse, buy or sell on myMaket. By creating an account or placing an order you agree to them."],
      ["Accounts", "You must give accurate details and keep your password safe. You're responsible for activity on your account. We may suspend accounts that break these terms or the law."],
      ["Buying", "When you order, your agreement is with the store selling the product. You send your order to the store on WhatsApp and pay the store directly, by the method you agree with them. myMaket doesn't take part in the payment, doesn't hold your money and isn't the seller. Only pay once the store has confirmed your order."],
      ["Selling", "Stores must own the rights to what they sell, describe products and prices accurately, keep their WhatsApp number up to date, reply to orders promptly, deliver what was agreed and follow the Refund and Shipping policies. Stores must never ask buyers for PINs or passwords. We may remove listings or suspend stores that break these rules or that buyers report for not delivering."],
      ["Discount codes", "Some stores may offer their own discount codes or prices. Agree any discount with the store in your WhatsApp chat before paying."],
      ["Community", "Posts, comments and profiles in Groups and Members must be respectful and lawful. Don't share other people's personal details, spam or harass. We may remove content and accounts that don't follow these rules."],
      ["Liability", "myMaket provides the marketplace as is and connects buyers with stores. Because payment and delivery are agreed directly between buyer and store, we aren't responsible for payments made to stores or for products they sell, but we will act on reports of stores that don't deliver. Nothing here limits rights you have under consumer law."],
      ["Changes", "We may update these terms. If changes are significant we'll let account holders know by email."],
    ],
  },
  privacy: {
    title: "Privacy Policy",
    updated: "29 October 2026",
    sections: [
      ["What we collect", "Your name, email and password when you sign up; what you save to your wishlist; and the details you type at checkout (name, phone, delivery area), which go into your WhatsApp message. We also count anonymous visits (see Cookies)."],
      ["How we use it", "To run your account, show stores your order details when you send them a WhatsApp message, prevent fraud and send service emails. We only send marketing emails if you subscribe, and you can unsubscribe at any time."],
      ["What stores see", "A store sees what you send it on WhatsApp: your WhatsApp name and number and the order details in the message. Your WhatsApp chats are between you and the store; myMaket can't read them. Stores may only use your details to handle your order."],
      ["What other members see", "If your profile is public, other signed-in members can see your name, photo, short bio, store and follower count in the Members directory. You can hide your profile in account settings. Posts and comments in public groups are visible to anyone."],
      ["Where data is stored", "Data is stored with our hosting and database providers (Vercel and Supabase) in secure data centres, which may be outside your country."],
      ["Your rights", "You can view and update your details in account settings, download your data or ask us to delete your account by contacting us using the details in the footer."],
      ["Cookies", "We use essential cookies to keep you signed in and remember your cart, a referral cookie when you arrive through an affiliate link, and an anonymous visitor cookie so we can count visits. Visit counts record the page, the country, the type of device and the site you came from. We don't store your IP address and we don't track you on other sites."],
    ],
  },
  accessibility: {
    title: "Accessibility Statement",
    updated: "29 October 2026",
    sections: [
      ["Our commitment", "We want everyone to be able to shop, sell and take part in the myMaket community. We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.1 at level AA."],
      ["What we've done", "Pages work with a keyboard and screen readers, images and buttons have text alternatives, text can be resized, and we respect your device's reduced-motion setting."],
      ["Known limitations", "Some product photos and descriptions are uploaded by stores and may lack detailed alternative text. Embedded content from payment providers is governed by their own accessibility standards."],
      ["Tell us", "If something isn't accessible to you, contact us using the details in the footer. Tell us the page and what went wrong and we'll work to fix it."],
    ],
  },
};

export const FAQ: [string, string][] = [
  ["What is myMaket?", "myMaket is a marketplace where independent creators sell clothing, prints, downloads, courses, event tickets and services from their own storefronts. You can shop from many stores in one checkout."],
  ["How do I order?", "Open a product and tap “Order on WhatsApp”. WhatsApp opens with a message to that store, with the store's name, the product, the price and a link, so just press send. To order several things, add them to your cart and send each store its order from checkout."],
  ["How do I pay?", "You pay the store directly. Tap “Order on WhatsApp” on a product (or send your cart from checkout) and WhatsApp opens with your order written for that store. The store replies to confirm, and you agree how to pay, usually mobile money (MTN, Airtel, Zamtel) or cash on delivery. Only pay once the store has confirmed your order."],
  ["Where are my downloads?", "For digital items like e-books, templates and courses, the store sends the file or access link to you in your WhatsApp chat after you've paid. If it hasn't arrived, message the store in the same chat."],
  ["How do discount codes work?", "Some stores offer their own discounts. Ask the store in your WhatsApp chat and agree the final price before you pay."],
  ["Is it safe to pay a store?", "Only pay once the store has confirmed your order in the chat, and keep the chat as your record. myMaket will never ask you for money or your PIN, and never messages you first about a payment. If a store doesn't deliver, report it to us using the details in the footer."],
  ["Can I return something?", "Yes. If a physical item arrives damaged or not as described, message the store in your WhatsApp chat within 7 days, with photos. Digital items can be refunded if the file is faulty. Because you pay the store directly, the store handles the refund. See the Refund Policy for details."],
  ["How do I start selling?", "Choose “Sell on myMaket”, pick your store link, add your WhatsApp number and your first product, and you're live. Customers send their orders straight to your WhatsApp and pay you directly."],
  ["What are Groups and Members?", "Groups are community spaces to share drops, ask questions and chat. Members lets signed-in users find and follow creators and other shoppers. You can hide your profile any time."],
];
