// Site-wide settings you may want to edit.

// Top sponsorship bar. Set enabled to false to hide it, or point it at a paying sponsor.
export const sponsor = {
  enabled: false,
  label: 'Sponsored',
  text: 'Your brand here. Reach shoppers who are looking for discounts.',
  cta: 'Advertise with us',
  href: '/contact',
};

// Email alert form. Paste the URL of a form service here (for example a Formspree form endpoint).
// The form sends name, email and brand as a POST request. Leave empty until a service is connected.
export const subscribeEndpoint = '/api/notify';

// Submit a deal form. Same idea as above: paste a form service URL here to receive submissions.
export const submitDealEndpoint = '/api/submit-deal';
