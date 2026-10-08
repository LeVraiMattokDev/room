import type { Lang } from './room/types';

/**
 * Legal pages (terms of use, terms of sale, privacy). The operator's identity
 * comes from the environment (LEGAL_NAME, LEGAL_ADDRESS, LEGAL_EMAIL) so it can
 * be filled in without touching the code. These texts are a sound starting
 * point, not legal advice: have them reviewed before scaling up.
 */

export type LegalDoc = 'terms' | 'sales' | 'privacy';
export const LEGAL_DOCS: LegalDoc[] = ['terms', 'sales', 'privacy'];
export const LEGAL_UPDATED = '2026-10-08';

export interface Operator {
  name: string | null;
  address: string | null;
  email: string | null;
}

export function operator(): Operator {
  const v = (k: string) => process.env[k]?.trim() || null;
  return { name: v('LEGAL_NAME'), address: v('LEGAL_ADDRESS'), email: v('LEGAL_EMAIL') };
}

export type Block = { h: string; p?: string[]; list?: string[] };
export interface LegalText {
  title: string;
  intro: string;
  sections: Block[];
}

/** `{email}` in the texts is replaced by the contact address. */
const FR: Record<LegalDoc, LegalText> = {
  terms: {
    title: 'Conditions générales d’utilisation',
    intro:
      'Ces conditions encadrent l’utilisation de Room, un service qui permet de créer une petite chambre en pixel art accessible par un lien public. En créant un compte, tu les acceptes.',
    sections: [
      {
        h: '1. Le service',
        p: [
          'Room permet de créer une room publique à l’adresse du site suivie de ton pseudo, d’y placer des objets et d’y associer du contenu : liens, musique, photos, projets, bio et réseaux sociaux.',
          'L’offre gratuite est sans limite de durée. L’offre payante Room+ est régie par les conditions générales de vente.',
        ],
      },
      {
        h: '2. Ton compte',
        list: [
          'Tu dois avoir au moins 16 ans, ou l’accord d’un représentant légal.',
          'Les informations que tu donnes doivent être exactes, en particulier ton adresse email.',
          'Tu es responsable de la confidentialité de ton mot de passe et de ce qui est fait depuis ton compte.',
          'Un compte correspond à une personne ou à un projet. La revente de comptes ou de pseudos n’est pas autorisée.',
        ],
      },
      {
        h: '3. Ton pseudo',
        p: [
          'Ton pseudo est public et unique. Il ne doit pas usurper l’identité d’une autre personne ou d’une marque, ni prêter à confusion avec le service lui-même. Nous pouvons retirer ou modifier un pseudo qui enfreint ces règles, ou qui fait l’objet d’une réclamation fondée d’un ayant droit.',
        ],
      },
      {
        h: '4. Ton contenu',
        p: [
          'Tu restes propriétaire de ce que tu publies. Tu nous accordes une licence gratuite, non exclusive et mondiale, limitée à ce qui est nécessaire pour héberger, redimensionner, afficher et partager ton contenu dans le cadre du service, pendant la durée de ton compte.',
          'Tu garantis disposer des droits nécessaires sur les photos, textes et liens que tu publies. Il est interdit de publier ou de faire pointer vers :',
        ],
        list: [
          'du contenu illégal, haineux, harcelant, violent, ou portant atteinte à la dignité humaine ;',
          'du contenu sexuel explicite, ou tout contenu sexuel impliquant des mineurs ;',
          'des données personnelles de tiers sans leur accord ;',
          'du contenu qui viole des droits d’auteur, des marques ou d’autres droits de tiers ;',
          'des pages d’hameçonnage (phishing), des logiciels malveillants, des arnaques ou du spam.',
        ],
      },
      {
        h: '5. Modération et signalements',
        p: [
          'Pour signaler une room, écris à {email} en indiquant son adresse et la raison du signalement.',
          'En cas de violation de ces conditions, nous pouvons retirer un contenu, masquer une room ou suspendre un compte, si possible après t’avoir prévenu. En cas d’abus grave ou de contenu manifestement illégal, ces mesures peuvent être prises sans préavis.',
        ],
      },
      {
        h: '6. Disponibilité',
        p: [
          'Nous faisons notre possible pour que le service soit disponible et que tes données soient sauvegardées. Le service est toutefois fourni tel quel, sans garantie de disponibilité continue. Garde une copie de tes photos importantes.',
        ],
      },
      {
        h: '7. Responsabilité',
        p: [
          'Dans les limites permises par la loi, notre responsabilité est exclue pour les dommages indirects et limitée, pour les autres dommages, aux montants payés pour le service au cours des douze derniers mois. Cette limitation ne s’applique pas en cas de faute intentionnelle ou de négligence grave.',
        ],
      },
      {
        h: '8. Fin du compte',
        p: [
          'Tu peux supprimer ton compte à tout moment depuis la page Compte : ta room, tes photos et tes données sont alors effacées. Un abonnement Room+ actif doit d’abord être résilié.',
          'Nous pouvons fermer un compte en cas de violation grave ou répétée de ces conditions.',
        ],
      },
      {
        h: '9. Modifications',
        p: [
          'Nous pouvons faire évoluer ces conditions. Les changements importants sont annoncés au moins 30 jours à l’avance. Si tu continues à utiliser le service après leur entrée en vigueur, tu les acceptes.',
        ],
      },
      {
        h: '10. Droit applicable',
        p: [
          'Ces conditions sont soumises au droit suisse. Le for est au siège de l’éditeur, sous réserve des règles impératives qui protègent les consommateurs, notamment celles de leur pays de résidence.',
        ],
      },
    ],
  },
  sales: {
    title: 'Conditions générales de vente',
    intro:
      'Ces conditions s’appliquent à l’abonnement Room+. Elles complètent les conditions d’utilisation. Tu les acceptes au moment de souscrire.',
    sections: [
      {
        h: '1. L’offre Room+',
        p: ['Room+ est un abonnement qui donne accès, tant qu’il est actif, à :'],
        list: [
          'des thèmes et des objets supplémentaires, dont des objets animés ;',
          'le retrait du badge « fait avec Room » ;',
          'des statistiques de visite ;',
          'un quota de photos plus élevé.',
        ],
      },
      {
        h: '2. Prix',
        p: [
          'Room+ coûte {priceMonth} par mois ou {priceYear} par an. Les prix sont indiqués en euros, taxes comprises le cas échéant. Le prix applicable est celui affiché au moment de la souscription.',
          'En cas de changement de prix, tu es prévenu au moins 30 jours avant ton prochain renouvellement. Tu peux alors résilier avant qu’il ne s’applique.',
        ],
      },
      {
        h: '3. Paiement et renouvellement',
        p: [
          'Le paiement est traité par Stripe : tes données de carte ne transitent jamais par nos serveurs.',
          'L’abonnement est payé au début de chaque période, puis renouvelé automatiquement pour la même durée jusqu’à ce que tu le résilies.',
        ],
      },
      {
        h: '4. Codes promo et mois offerts',
        p: [
          'Un code promo saisi sur la page de paiement s’applique selon les conditions indiquées lors de sa diffusion (durée, montant).',
          'Room+ peut aussi être offert sans paiement jusqu’à une date donnée. Dans ce cas, il s’arrête automatiquement à cette date, sans renouvellement.',
        ],
      },
      {
        h: '5. Droit de rétractation',
        p: [
          'Tu peux te rétracter dans les 14 jours qui suivent ta première souscription, sans avoir à te justifier, en écrivant à {email}. Nous te remboursons alors l’intégralité du montant payé, dans les 14 jours, par le même moyen de paiement.',
        ],
      },
      {
        h: '6. Résiliation',
        p: [
          'Tu peux résilier à tout moment depuis Compte → Gérer l’abonnement. La résiliation prend effet à la fin de la période déjà payée : tu gardes Room+ jusqu’à cette date. Sauf obligation légale ou rétractation (point 5), les périodes entamées ne sont pas remboursées au prorata.',
        ],
      },
      {
        h: '7. Échec de paiement',
        p: [
          'Si un paiement échoue, Stripe retente le prélèvement pendant quelques jours, et Room+ reste actif pendant ce temps. Si le paiement n’aboutit pas, l’abonnement prend fin.',
        ],
      },
      {
        h: '8. Fin de Room+',
        p: [
          'Quand Room+ prend fin, ta room reste en ligne et rien n’est supprimé. Les thèmes et objets premium sont simplement masqués aux visiteurs jusqu’à un nouvel abonnement, et le badge réapparaît.',
        ],
      },
      {
        h: '9. Réclamations et droit applicable',
        p: [
          'Pour toute question ou réclamation : {email}.',
          'Ces conditions sont soumises au droit suisse, sous réserve des règles impératives qui protègent les consommateurs de leur pays de résidence. Les consommateurs de l’Union européenne peuvent aussi recourir à la plateforme européenne de règlement en ligne des litiges.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Politique de confidentialité',
    intro:
      'Cette politique explique quelles données Room traite, pourquoi et pendant combien de temps. Elle suit la loi fédérale suisse sur la protection des données (nLPD) et, pour les personnes dans l’Union européenne, le RGPD.',
    sections: [
      {
        h: '1. Responsable du traitement',
        p: ['Le responsable est l’éditeur indiqué en haut de cette page. Contact : {email}.'],
      },
      {
        h: '2. Données traitées',
        list: [
          'Compte : email, pseudo, mot de passe (stocké uniquement sous forme hachée, illisible même pour nous), langue, date de création.',
          'Ta room : objets, textes, liens et photos que tu publies. Les photos sont redimensionnées et leurs métadonnées (dont la localisation GPS) sont supprimées à l’envoi.',
          'Abonnement : identifiant client Stripe, statut et dates de l’abonnement. Les données de carte sont traitées uniquement par Stripe.',
          'Statistiques de visite : nombre de vues et de clics par jour. Pour compter les visiteurs uniques, nous calculons une empreinte à sens unique (adresse IP + navigateur + jour + secret), conservée 2 jours puis effacée. Nous ne stockons pas les adresses IP.',
          'Sécurité : des compteurs temporaires par adresse IP limitent les abus (connexion, inscription, envois). Ils sont effacés après 24 heures.',
        ],
      },
      {
        h: '3. Cookies',
        p: [
          'Room n’utilise ni publicité ni traceur. Deux cookies seulement : un cookie de session, indispensable pour rester connecté, et un cookie qui mémorise la langue choisie.',
          'Si une room contient un lecteur Spotify, SoundCloud ou YouTube, il ne se charge que quand tu ouvres le panneau musique. Ces services peuvent alors déposer leurs propres cookies, selon leurs politiques. YouTube est intégré en mode « sans cookie ».',
        ],
      },
      {
        h: '4. Finalités et bases légales',
        list: [
          'Fournir le service et afficher les rooms : exécution du contrat.',
          'Facturer Room+ : exécution du contrat et obligations comptables.',
          'Sécurité et prévention des abus : intérêt légitime.',
          'Statistiques de visite agrégées : intérêt légitime (aucun profil, aucune donnée revendue).',
        ],
      },
      {
        h: '5. Hébergement et destinataires',
        p: [
          'Le site et ses données sont hébergés sur un serveur exploité par l’éditeur, en Suisse. Nous ne vendons ni ne louons aucune donnée.',
          'Seuls destinataires : Stripe (paiements ; Stripe Payments Europe, Irlande, et ses sous-traitants, avec des garanties contractuelles pour les transferts hors de Suisse et de l’UE), et les fournisseurs de lecteurs intégrés mentionnés au point 3, uniquement quand un visiteur les ouvre.',
        ],
      },
      {
        h: '6. Durée de conservation',
        list: [
          'Compte et room : jusqu’à la suppression du compte. Les sauvegardes sont ensuite écrasées en 14 jours au plus.',
          'Photos retirées d’une room : supprimées automatiquement.',
          'Facturation : les factures et paiements sont conservés par Stripe selon ses obligations légales. De notre côté, le statut d’abonnement est gardé jusqu’à la suppression du compte.',
          'Empreintes de visite : 2 jours. Compteurs anti-abus : 24 heures.',
        ],
      },
      {
        h: '7. Tes droits',
        p: [
          'Tu peux accéder à tes données, les corriger, les exporter, t’opposer à un traitement ou demander leur suppression. Ton pseudo, ta room et ton mot de passe se modifient directement dans l’éditeur et la page Compte, et la suppression du compte efface tout. Pour toute autre demande : {email}. Nous répondons dans les 30 jours.',
          'Tu peux aussi déposer une réclamation auprès du Préposé fédéral à la protection des données et à la transparence (PFPDT) ou, dans l’UE, auprès de l’autorité de contrôle de ton pays.',
        ],
      },
      {
        h: '8. Sécurité',
        p: [
          'Les connexions sont chiffrées (HTTPS) et les mots de passe hachés avec argon2. L’accès au serveur est restreint et les données sont sauvegardées régulièrement.',
        ],
      },
    ],
  },
};

const EN: Record<LegalDoc, LegalText> = {
  terms: {
    title: 'Terms of use',
    intro:
      'These terms govern the use of Room, a service for creating a small pixel-art bedroom reachable through a public link. By creating an account, you accept them.',
    sections: [
      {
        h: '1. The service',
        p: [
          'Room lets you create a public room at the site address followed by your username, place objects in it and attach content: links, music, photos, projects, a bio and social profiles.',
          'The free plan has no time limit. The paid Room+ plan is governed by the terms of sale.',
        ],
      },
      {
        h: '2. Your account',
        list: [
          'You must be at least 16 years old, or have the consent of a legal guardian.',
          'The information you give must be accurate, in particular your email address.',
          'You are responsible for keeping your password secret and for what is done from your account.',
          'One account is for one person or project. Selling accounts or usernames is not allowed.',
        ],
      },
      {
        h: '3. Your username',
        p: [
          'Your username is public and unique. It must not impersonate another person or a brand, or be confusing with the service itself. We may remove or change a username that breaks these rules, or that is the subject of a well-founded claim by a rights holder.',
        ],
      },
      {
        h: '4. Your content',
        p: [
          'You keep ownership of what you publish. You grant us a free, non-exclusive, worldwide licence, limited to what is needed to host, resize, display and share your content as part of the service, for as long as your account exists.',
          'You confirm you hold the necessary rights to the photos, texts and links you publish. You may not publish, or link to:',
        ],
        list: [
          'illegal, hateful, harassing or violent content, or content that violates human dignity;',
          'sexually explicit content, or any sexual content involving minors;',
          'personal data of other people without their consent;',
          'content that infringes copyright, trademarks or other rights of third parties;',
          'phishing pages, malware, scams or spam.',
        ],
      },
      {
        h: '5. Moderation and reports',
        p: [
          'To report a room, write to {email} with its address and the reason for your report.',
          'If these terms are broken, we may remove content, hide a room or suspend an account, where possible after warning you. In cases of serious abuse or manifestly illegal content, we may act without notice.',
        ],
      },
      {
        h: '6. Availability',
        p: [
          'We do our best to keep the service available and your data backed up. The service is however provided as is, without any guarantee of uninterrupted availability. Keep a copy of the photos that matter to you.',
        ],
      },
      {
        h: '7. Liability',
        p: [
          'To the extent permitted by law, we are not liable for indirect damages, and our liability for other damages is limited to the amounts paid for the service in the last twelve months. This limitation does not apply to intentional misconduct or gross negligence.',
        ],
      },
      {
        h: '8. Ending your account',
        p: [
          'You can delete your account at any time from the Account page; your room, photos and data are then erased. An active Room+ subscription must be cancelled first.',
          'We may close an account in case of serious or repeated breach of these terms.',
        ],
      },
      {
        h: '9. Changes',
        p: [
          'We may update these terms. Significant changes are announced at least 30 days in advance. If you keep using the service after they take effect, you accept them.',
        ],
      },
      {
        h: '10. Governing law',
        p: [
          'These terms are governed by Swiss law. The place of jurisdiction is the operator’s registered address, subject to the mandatory rules protecting consumers, in particular those of their country of residence.',
        ],
      },
    ],
  },
  sales: {
    title: 'Terms of sale',
    intro:
      'These terms apply to the Room+ subscription. They complement the terms of use. You accept them when you subscribe.',
    sections: [
      {
        h: '1. Room+',
        p: ['Room+ is a subscription that gives access, while active, to:'],
        list: [
          'extra themes and objects, including animated ones;',
          'removal of the “made with Room” badge;',
          'visit statistics;',
          'a higher photo quota.',
        ],
      },
      {
        h: '2. Price',
        p: [
          'Room+ costs {priceMonth} per month or {priceYear} per year. Prices are in euros, including applicable taxes where relevant. The price that applies is the one shown when you subscribe.',
          'If the price changes, you are told at least 30 days before your next renewal, and you can cancel before the new price applies.',
        ],
      },
      {
        h: '3. Payment and renewal',
        p: [
          'Payments are processed by Stripe: your card details never pass through our servers.',
          'The subscription is paid at the start of each period, then renewed automatically for the same length until you cancel.',
        ],
      },
      {
        h: '4. Promo codes and free months',
        p: [
          'A promo code entered on the payment page applies under the conditions stated when it was issued (duration, amount).',
          'Room+ can also be given for free until a set date. In that case it ends automatically on that date and is not renewed.',
        ],
      },
      {
        h: '5. Right of withdrawal',
        p: [
          'You can withdraw within 14 days of your first subscription, without giving a reason, by writing to {email}. We then refund the full amount paid within 14 days, using the same payment method.',
        ],
      },
      {
        h: '6. Cancellation',
        p: [
          'You can cancel at any time from Account → Manage subscription. Cancellation takes effect at the end of the period already paid: you keep Room+ until then. Except where required by law or in case of withdrawal (section 5), started periods are not refunded pro rata.',
        ],
      },
      {
        h: '7. Failed payments',
        p: [
          'If a payment fails, Stripe retries it over a few days, and Room+ stays active meanwhile. If the payment does not go through, the subscription ends.',
        ],
      },
      {
        h: '8. When Room+ ends',
        p: [
          'When Room+ ends, your room stays online and nothing is deleted. Premium themes and objects are simply hidden from visitors until you subscribe again, and the badge comes back.',
        ],
      },
      {
        h: '9. Complaints and governing law',
        p: [
          'For any question or complaint: {email}.',
          'These terms are governed by Swiss law, subject to the mandatory consumer protection rules of your country of residence. Consumers in the European Union can also use the EU online dispute resolution platform.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy policy',
    intro:
      'This policy explains what data Room processes, why, and for how long. It follows the Swiss Federal Act on Data Protection (FADP) and, for people in the European Union, the GDPR.',
    sections: [
      {
        h: '1. Controller',
        p: ['The controller is the operator shown at the top of this page. Contact: {email}.'],
      },
      {
        h: '2. Data we process',
        list: [
          'Account: email, username, password (stored only as a one-way hash, unreadable even to us), language, creation date.',
          'Your room: the objects, texts, links and photos you publish. Photos are resized and their metadata (including GPS location) is removed on upload.',
          'Subscription: Stripe customer id, subscription status and dates. Card data is processed by Stripe only.',
          'Visit statistics: views and clicks per day. To count unique visitors we compute a one-way fingerprint (IP address + browser + day + secret), kept for 2 days and then erased. We do not store IP addresses.',
          'Security: temporary per-IP counters limit abuse (login, signup, uploads). They are erased after 24 hours.',
        ],
      },
      {
        h: '3. Cookies',
        p: [
          'Room uses no ads and no trackers. Only two cookies: a session cookie, needed to stay logged in, and a cookie that remembers your language.',
          'If a room contains a Spotify, SoundCloud or YouTube player, it only loads when you open the music panel. These services may then set their own cookies under their own policies. YouTube is embedded in “no-cookie” mode.',
        ],
      },
      {
        h: '4. Purposes and legal bases',
        list: [
          'Providing the service and showing rooms: performance of the contract.',
          'Billing Room+: performance of the contract and accounting obligations.',
          'Security and abuse prevention: legitimate interest.',
          'Aggregated visit statistics: legitimate interest (no profiles, no data sold).',
        ],
      },
      {
        h: '5. Hosting and recipients',
        p: [
          'The site and its data are hosted on a server run by the operator, in Switzerland. We never sell or rent any data.',
          'The only recipients are Stripe (payments; Stripe Payments Europe, Ireland, and its sub-processors, with contractual safeguards for transfers outside Switzerland and the EU) and the embedded player providers listed in section 3, only when a visitor opens them.',
        ],
      },
      {
        h: '6. Retention',
        list: [
          'Account and room: until the account is deleted. Backups are then overwritten within 14 days at most.',
          'Photos removed from a room: deleted automatically.',
          'Billing: invoices and payments are kept by Stripe under its legal obligations. On our side, the subscription status is kept until the account is deleted.',
          'Visit fingerprints: 2 days. Abuse-prevention counters: 24 hours.',
        ],
      },
      {
        h: '7. Your rights',
        p: [
          'You can access, correct and export your data, object to processing, or ask for deletion. Your username, room and password can be changed directly in the editor and on the Account page, and deleting your account erases everything. For anything else: {email}. We answer within 30 days.',
          'You can also lodge a complaint with the Swiss Federal Data Protection and Information Commissioner (FDPIC) or, in the EU, with the supervisory authority of your country.',
        ],
      },
      {
        h: '8. Security',
        p: [
          'Connections are encrypted (HTTPS) and passwords are hashed with argon2. Server access is restricted and data is backed up regularly.',
        ],
      },
    ],
  },
};

export function legalText(doc: LegalDoc, lang: Lang): LegalText {
  return (lang === 'fr' ? FR : EN)[doc];
}
