/* Merchant-owned storefront labels. Product/variant IDs and checkout data are never translated. */
(() => {
 const url=new URL(location.href), selected=url.searchParams.get('lang');
 const storageKey='cultivated-shop-language';
 let fr=selected==='fr';
 try{
  if(!selected&&(url.searchParams.has('shipping')||url.searchParams.has('checkout')))fr=sessionStorage.getItem(storageKey)==='fr';
  if(selected==='fr'||selected==='en')sessionStorage.setItem(storageKey,selected);
 }catch{}
 if(fr){document.documentElement.lang='fr-CA';if(!selected){url.searchParams.set('lang','fr');history.replaceState(history.state,'',url);}}
 const plain=new Map([
  ['Shop','Boutique'],['All Products','Tous les produits'],['Shop navigation','Navigation de la boutique'],['Shop footer','Pied de page de la boutique'],
  ['CULTIVATED® Shop','Boutique CULTIVATED®'],['CULTIVATED CO. Merch','Boutique CULTIVATED CO.'],['Cart summary','Sommaire du panier'],['Cart, 0 items','Panier, 0 article'],['Open cart, 0 items','Ouvrir le panier, 0 article'],
  ['Skip to content','Aller au contenu'],['Cart','Panier'],['Your cart','Votre panier'],['Your Cart','Votre panier'],['Your cart is empty.','Votre panier est vide.'],
  ['ORDER SUMMARY','RÉCAPITULATIF DE LA COMMANDE'],['View cart','Voir le panier'],['Subtotal','Sous-total'],['subtotal ','sous-total '],['Order total','Total de la commande'],
  ['Subscribe','S’abonner'],['SUBSCRIBE','S’ABONNER'],['Sign up for product release updates.','Inscrivez-vous pour connaître les prochaines sorties.'],['Join the mailing list','S’inscrire à la liste d’envoi'],['Close','Fermer'],['Close cart','Fermer le panier'],['Close product details','Fermer la fiche produit'],
  ['Featured Cultivated products','Produits Cultivated en vedette'],['Holiday Collection products','Produits de la collection des Fêtes'],['More Cultivated products','Autres produits Cultivated'],['Additional holiday products','Autres produits des Fêtes'],
  ['Holiday Collection','Collection des Fêtes'],['Holiday ’26','Fêtes 2026'],["Holiday '26",'Fêtes 2026'],['Photo series','Série photo'],['Seasonal drop','Sortie saisonnière'],
  ['Coming Soon','Bientôt offert'],['Coming soon','Bientôt offert'],['accessories','accessoires'],['Pre-order','Précommander'],['pre-order','précommander'],['TBD','À déterminer'],
  ['Black','Noir'],['White','Blanc'],['Ivory','Ivoire'],['Charcoal','Gris charbon'],['Gray','Gris'],['Washed Charcoal','Gris charbon délavé'],['Forest green','Vert forêt'],['Navy','Bleu marine'],
  ['Choose a design','Choisir un motif'],['Choose size and colour at checkout','Choisir la taille et la couleur au moment de passer la commande'],['Choose size at checkout','Choisir la taille au moment de passer la commande'],
  ['T-shirt size','Taille du t-shirt'],['Size','Taille'],['Size: ','Taille : '],['Colour: ','Couleur : '],['Design: ','Motif : '],['Select Size','Choisir une taille'],['Colours','Couleurs'],['Tote designs','Motifs du sac fourre-tout'],
  ['Free local pickup','Ramassage local gratuit'],['· Free local pickup.','· Ramassage local gratuit.'],['Free Pickup','Ramassage gratuit'],['Delivery method','Mode de livraison'],
  ['Add to preview cart','Ajouter au panier de prévisualisation'],['Preview cart. No payment is taken.','Panier de prévisualisation. Aucun paiement ne sera perçu.'],
  ['From $35','À partir de 35 $ CA'],['From ','À partir de '],['CAD','$ CA'],
  ['* Free Ontario shipping on eligible orders over CA$350.','* Livraison gratuite en Ontario pour les commandes admissibles de plus de 350 $ CA.'],
  ['Ontario Shipping (free)','Livraison en Ontario (gratuite)'],['Ontario Shipping (CA$30)','Livraison en Ontario (30 $ CA)'],['Ontario shipping address','Adresse de livraison en Ontario'],
  ['Recipient name','Nom du destinataire'],['Street address','Adresse municipale'],['Apartment or unit (optional)','Appartement ou unité (facultatif)'],['City','Ville'],
  ['Ontario postal code','Code postal de l’Ontario'],['Country','Pays'],['Province or state','Province ou État'],['Select province or state','Choisir une province ou un État'],
  ['United States','États-Unis'],['United Kingdom','Royaume-Uni'],['Shipping address','Adresse de livraison'],['Postal code or ZIP','Code postal'],
  ['4260 Weston Rd, North York, ON M9L 1W9. Wait for your pickup confirmation.','4260, chemin Weston, North York (Ontario) M9L 1W9. Attendez la confirmation avant de venir chercher votre commande.'],
  ['Get shipping quote','Obtenir le tarif de livraison'],['Get a shipping quote','Obtenir le tarif de livraison'],['Getting a shipping quote.','Recherche du tarif de livraison en cours.'],
  ['Standard tracked shipping','Livraison standard avec suivi'],['Tracked shipping','Livraison avec suivi'],['Tax','Taxes'],
  ['Shipping quote expired. Request a new quote.','Le tarif de livraison a expiré. Demandez un nouveau tarif.'],
  ['Shipping quote unavailable. Check the address and try again, or choose pickup.','Le tarif de livraison est indisponible. Vérifiez l’adresse et réessayez, ou choisissez le ramassage.'],
  ['Tracked shipping is temporarily unavailable. Try again later or choose free pickup.','La livraison avec suivi est temporairement indisponible. Réessayez plus tard ou choisissez le ramassage gratuit.'],
  ['UK shipping is not available for this cart.','La livraison au Royaume-Uni n’est pas offerte pour ce panier.'],
  ['Tracked shipping is not available for this item selection or quantity. Try a different cart or choose free pickup if available.','La livraison avec suivi n’est pas offerte pour ces articles ou cette quantité. Modifiez votre panier ou choisissez le ramassage gratuit, s’il est offert.'],
  ['Shipping is unavailable for this cart and destination. Choose another available destination or change your cart.','La livraison n’est pas offerte pour ce panier et cette destination. Choisissez une autre destination admissible ou modifiez votre panier.'],
  ['Import duties, taxes and brokerage are not included. The recipient may owe them on delivery.','Les droits de douane, taxes et frais de courtage ne sont pas inclus. Le destinataire pourrait devoir les payer à la livraison.'],
  ['Orders are made to order; carrier transit starts after production.','Les articles sont fabriqués sur commande. Le délai de transport commence après la production.'],
  ['Carrier transit begins after production.','Le délai de transport commence après la production.'],
  ['Shipping unavailable','Livraison indisponible'],['Shipping quote unavailable','Tarif de livraison indisponible'],['Minimum not met','Minimum non atteint'],
  ['Free pickup is not available for this cart.','Le ramassage gratuit n’est pas offert pour ce panier.'],['Shipping is not available for this cart size or item selection.','La livraison n’est pas offerte pour ces articles ou cette quantité.'],
  ['This cart is too large or has an unavailable item. Review your items and try again.','Votre panier contient trop d’articles ou un article indisponible. Vérifiez votre panier et réessayez.'],
  ['Shipping isn’t available for every item in this cart.','La livraison n’est pas offerte pour tous les articles de ce panier.'],['Checkout','Passer la commande'],
  ['Checking checkout availability.','Vérification de la disponibilité du paiement.'],['Opening checkout.','Ouverture de la page de paiement.'],
  ['Choose a size for every garment before checking out. Remove any item missing a size, then add it back with a size.','Choisissez une taille pour chaque vêtement avant de passer la commande. Retirez tout article sans taille, puis ajoutez-le de nouveau avec la taille voulue.'],
  ['Checkout is temporarily unavailable. Your cart is still here.','Le paiement est temporairement indisponible. Votre panier a été conservé.'],
  ['Refresh the shipping quote before checking out.','Actualisez le tarif de livraison avant de passer la commande.'],
  ['Checkout is unavailable. Your cart is still here.','Le paiement est indisponible. Votre panier a été conservé.'],
  ['Checkout did not open. Your cart is still here.','La page de paiement ne s’est pas ouverte. Votre panier a été conservé.'],
  ['Back from Stripe. Check your payment confirmation before placing another order.','De retour de Stripe. Vérifiez votre confirmation de paiement avant de passer une nouvelle commande.'],
  ['Checkout was canceled. Your cart is still here.','Le paiement a été annulé. Votre panier a été conservé.'],
  ['Gray is now Charcoal. Confirm the colour before checkout.','La couleur Gris est maintenant Gris charbon. Confirmez la couleur avant de passer la commande.'],['Confirm Charcoal','Confirmer la couleur Gris charbon'],
  ['Confirm the updated colour above to continue.','Confirmez la couleur mise à jour ci-dessus pour continuer.'],
  ['Quantity','Quantité'],['Quantity for ','Quantité pour '],['Decrease quantity for ','Réduire la quantité : '],['Increase quantity for ','Augmenter la quantité : '],
  ['Remove','Retirer'],['Remove ','Retirer '],['remove','retirer'],['add to cart','Ajouter au panier'],['✓ in cart','✓ Dans le panier'],['Your cart is full.','Votre panier est plein.'],
  ['Previous item','Précédent'],['Next item','Suivant'],['Browse products','Parcourir les produits'],['Keep shopping','Poursuivre les achats'],['keep shopping','Poursuivre les achats'],['Product designs','Motifs des produits'],
  ['Checking pre-order availability…','Vérification de la disponibilité en précommande…'],['Not available to order yet.','Pas encore offert à la commande.'],
  ['Couldn’t check availability. ','Impossible de vérifier la disponibilité. '],['Pre-order unavailable','Précommande indisponible'],['Try again','Réessayer'],
  ['Size chart','Guide des tailles'],['Bag dimensions','Dimensions du sac'],['Garment measurements in inches','Mesures du vêtement en pouces'],['Chest','Poitrine'],['Back length','Longueur dos'],['Sleeve','Manche'],
  ['Chest is measured around the garment. Back length runs from the high shoulder point to the back hem; sleeve length starts at the centre back neck and runs over the shoulder.','Mesurez le tour de poitrine sur le vêtement. Mesurez la longueur du dos du point haut de l’épaule à l’ourlet arrière. Mesurez la manche du milieu de la nuque, en passant par l’épaule.'],
  ['18″ wide × 16″ high × 6″ deep, excluding handles. Handles are 26″ long.','18 po de largeur × 16 po de hauteur × 6 po de profondeur, sans les anses. Les anses mesurent 26 po.'],
  ['Plain','Uni'],['Jingle Bells','Jingle Bells'],['Jingle Bell Rock','Jingle Bell Rock'],['Wreath','Couronne'],['Nutcracker','Casse-noisette'],['Little Drummer Boy','Le Petit Tambour'],
 ]);
 // Shared presentation labels match the checkout and order-notice catalog by SKU (not payload values).
 const productNames=new Map(Object.entries({
  "CULTIVATED® Uzi + JT T-Shirt":"CULTIVATED® T-shirt Uzi + JT",
  "CULTIVATED® Uzi + JT Sweater":"CULTIVATED® Chandail Uzi + JT",
  "CULTIVATED® Uzi + JT Hooded Sweater":"CULTIVATED® Chandail à capuchon Uzi + JT",
  "CULTIVATED® Wordmark T-Shirt":"CULTIVATED® T-shirt à mot-symbole",
  "CULTIVATED® Wordmark Sweater":"CULTIVATED® Chandail à mot-symbole",
  "CULTIVATED® Wordmark Hooded Sweater":"CULTIVATED® Chandail à capuchon avec mot-symbole",
  "CULTIVATED® 3C Logo T-Shirt":"CULTIVATED® T-shirt à logo 3C",
  "CULTIVATED® 3C Logo Hooded Sweater":"CULTIVATED® Chandail à capuchon avec logo 3C",
  "CULTIVATED® Do You Wanna Build A Snowman? T-Shirt":"CULTIVATED® T-shirt Do You Wanna Build A Snowman?",
  "CULTIVATED® Do You Wanna Build A Snowman? T-Shirt Alt":"CULTIVATED® T-shirt Do You Wanna Build A Snowman? (variante)",
  "CULTIVATED® On Ice T-Shirt":"CULTIVATED® T-shirt On Ice",
  "CULTIVATED® Snow Globe T-Shirt":"CULTIVATED® T-shirt Snow Globe",
  "CULTIVATED® Santa Shush T-Shirt":"CULTIVATED® T-shirt Santa Shush",
  "CULTIVATED® Dear Santa Letter T-Shirt":"CULTIVATED® T-shirt Dear Santa Letter",
  "CULTIVATED® High Guide T-Shirt":"CULTIVATED® T-shirt High Guide",
  "CULTIVATED® Canvas Tote":"CULTIVATED® Sac fourre-tout en toile",
  "Tis the Season T-Shirt":"CULTIVATED® T-shirt ’Tis The Season",
  "CULTIVATED® ’Tis the Season T-Shirt":"CULTIVATED® T-shirt ’Tis The Season",
  "CULTIVATED® 'Tis the Season T-Shirt":"CULTIVATED® T-shirt ’Tis The Season",
  'CULTIVATED® Ribbed Crew Socks':'Chaussettes mi-mollet côtelées CULTIVATED®',
  'CULTIVATED® Candy Cane Crew Socks':'Chaussettes mi-mollet Candy Cane CULTIVATED®',
  'CULTIVATED® Triple Cs Clay Sticker':'Autocollant Triple Cs argile CULTIVATED®',
  'CULTIVATED® Cream Desk Mat':'Sous-main crème CULTIVATED®',
  'CULTIVATED® Cream Mug':'Tasse crème CULTIVATED®',
 }));
 const alt=new Map(Object.entries({
  'Black Hooded Sweater photo graphic mockup':'Aperçu du chandail à capuchon noir à imprimé photo',
  'Black Sweater photo graphic mockup':'Aperçu du chandail noir à imprimé photo',
  'Black T-Shirt photo graphic mockup':'Aperçu du t-shirt noir à imprimé photo',
  'Black ribbed crew sock with crossed red and cream candy canes and a small CULT wordmark below':'Chaussette mi-mollet noire côtelée, avec deux cannes de bonbon rouges et crème croisées au-dessus du logotype CULT',
  'Cream extended desk mat with oxblood Cultivated wordmark':'Sous-main allongé crème avec logotype Cultivated bordeaux',
  'Cream mug with red Cultivated wordmark':'Tasse crème avec logotype Cultivated rouge',
  'Darker clay Cultivated Triple Cs sticker with two-tone edges and flame details':'Autocollant Cultivated Triple Cs argile foncée, à bordures bicolores et détails de flamme',
  'Natural CULTIVATED® Canvas Tote':'Sac fourre-tout en toile naturelle CULTIVATED®',
  'Plain Cultivated canvas tote':'Sac fourre-tout uni en toile Cultivated',
  'Natural CULTIVATED® Ribbed Crew Socks':'Chaussettes mi-mollet côtelées CULTIVATED® de couleur naturelle',
  'Washed black T-shirt mockup with the illustrated ’Tis the Season print':'Aperçu du t-shirt noir délavé à imprimé illustré ’Tis the Season',
  'Washed charcoal CULTIVATED® High Guide T-Shirt with a red-nosed reindeer and an orbit of mushrooms and nugs':'T-shirt High Guide CULTIVATED® charbon délavé, avec un renne au nez rouge entouré de champignons et de bourgeons',
  'Preorder the CULTIVATED® ’Tis the Season T-Shirt':'Précommander le t-shirt ’Tis the Season CULTIVATED®',
  'View details for the CULTIVATED® ’Tis the Season T-Shirt':'Voir les détails du t-shirt ’Tis the Season CULTIVATED®',
  'Preorder the Cultivated Canvas Tote':'Précommander le sac fourre-tout en toile Cultivated',
 }));
 const knownCheckoutMessages=new Map([
  ['Get a current tracked shipping quote to check out.','Obtenez un tarif de livraison avec suivi à jour avant de passer la commande.'],
  ['Review your cart, options and delivery details.','Vérifiez votre panier, les options et les renseignements de livraison.'],
  ['This cart is too large for flat-rate shipping. Choose free pickup instead.','Ce panier dépasse la limite du tarif fixe. Choisissez plutôt le ramassage gratuit.'],
  ['An item is unavailable for this delivery method. Review your cart.','Un article n’est pas offert avec ce mode de livraison. Vérifiez votre panier.'],
  ['Too many checkout attempts. Wait a few minutes and try again.','Trop de tentatives de paiement. Attendez quelques minutes, puis réessayez.'],
 ]);
 function t(text){
  if(!fr||typeof text!=='string')return text;
  if(plain.has(text))return plain.get(text);
  if(productNames.has(text))return productNames.get(text);
  if(alt.has(text))return alt.get(text);
  if(text.startsWith('View ')&&productNames.has(text.slice(5)))return 'Voir '+productNames.get(text.slice(5));
  if(text.startsWith('Preorder the ')&&productNames.has(text.slice(13)))return 'Précommander '+productNames.get(text.slice(13));
  if(text.endsWith(' in black')&&productNames.has(text.slice(0,-9)))return productNames.get(text.slice(0,-9))+' en noir';
  return text;
 }
 const whole=new Intl.NumberFormat('fr-CA',{maximumFractionDigits:0,minimumFractionDigits:0});
 const fraction=new Intl.NumberFormat('fr-CA',{maximumFractionDigits:2,minimumFractionDigits:2});
 const frAmount=cents=>(cents%100===0?whole:fraction).format(cents/100)+'\u00a0$ CA';
 function localizeStatic(root){
  if(!fr)return;
  const description=document.querySelector('meta[name=description]');
  if(description)description.content='Découvrez les vêtements et accessoires Cultivated, les dernières sorties et les nouveautés à venir.';
  const candidates=root.querySelectorAll('[alt],[title],[aria-label],[placeholder]');
  for(const node of candidates)for(const a of ['alt','title','aria-label','placeholder'])if(node.hasAttribute(a))node.setAttribute(a,t(node.getAttribute(a)));
  const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let node;(node=walk.nextNode());){
   if(node.parentElement?.closest('script,style,svg'))continue;
   const key=node.nodeValue.trim();
   if(key)node.nodeValue=node.nodeValue.replace(key,()=>t(key));
  }
 }
 window.cultivatedLocale={fr,t,frAmount,localizeStatic,checkoutError:(value,fallback)=>fr?(knownCheckoutMessages.get(value)||t(fallback)):(value||fallback)};
})();
