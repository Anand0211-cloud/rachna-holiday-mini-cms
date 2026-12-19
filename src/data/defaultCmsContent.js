import logoImg from '../assets/logo.png';
import holidayTestimonial1Img from '../assets/holiday_testimonial_1.jpg';
import holidayTestimonial2Img from '../assets/holiday_testimonial_2.jpg';

export const PAGE_SLUG = 'holiday-mini';
export const SITE_CONFIG_ID = 'holiday-mini-2026';

export const ORIENTATION_OPTIONS = [
  {
    value: 'image-left',
    label: 'Left Image · Right Text',
    shortLabel: 'Img Left',
    description: '2-column editorial split with photo on the left and content on the right.'
  },
  {
    value: 'image-right',
    label: 'Right Image · Left Text',
    shortLabel: 'Img Right',
    description: '2-column editorial split with content on the left and photo on the right.'
  },
  {
    value: 'image-top',
    label: 'Top Image · Text Below',
    shortLabel: 'Img Top',
    description: 'Stacked layout with full-width photo above and text content below.'
  },
  {
    value: 'image-bottom',
    label: 'Top Text · Image Below',
    shortLabel: 'Img Bottom',
    description: 'Stacked layout with text content on top and full-width photo below.'
  }
];

export const BACKGROUND_OPTIONS = [
  { value: 'cream', label: 'Warm Cream (#F6F4EF)' },
  { value: 'ivory', label: 'Soft Ivory (#F8F6F0)' },
  { value: 'white', label: 'Pure White (#FFFFFF)' },
  { value: 'dark', label: 'Atelier Charcoal (#1C1713)' }
];

export const SECTION_TYPE_LABELS = {
  hero: 'Hero Banner',
  editorial: 'Editorial Story',
  split_offer: 'Offer & Pricing',
  portfolio: 'Portfolio Gallery',
  split_story: 'Feature Story',
  testimonials: 'Testimonials',
  split_showcase: 'Showcase Split',
  custom_media_text: 'Media + Text Block'
};

export const DEFAULT_SITE_CONFIG = {
  announcement_visible: true,
  announcement_text: 'Holiday Mini Sessions 2026 · Tenafly Atelier · Nov 29 & Dec 5',
  logo_url: logoImg,
  header_tagline: 'Luxury Portrait Atelier · Tenafly, NJ',
  header_cta_visible: true,
  header_cta_label: 'Reserve Session',
  header_cta_url: '#dates',
  header_cta_new_tab: false,
  footer_brand: 'Photography by Rachna',
  footer_subtitle: 'Luxury Portrait Atelier · Tenafly, NJ',
  instagram_url: 'https://www.instagram.com/photographybyrachna/',
  facebook_url: 'https://www.facebook.com/share/1PuyeAm11J/?mibextid=wwXIfr',
  footer_copyright: 'Photography by Rachna. All Rights Reserved. Luxury Portrait Photography in New Jersey & NYC.',
  terms_button_label: 'Studio Terms & Conditions',
  terms_intro:
    'This agreement is between Rachna Randev Photography, LLC, doing business as Photography by Rachna, hereinafter referred to as “Photography by Rachna,” “we,” “us,” or “our,” and the person completing the reservation, hereinafter referred to as “you” or “the Guest.”',
  terms_clauses: `1. Rescheduling
Your Portrait Session date is reserved exclusively for you. If you need to reschedule, please provide at least 7 days’ written notice. Your Session Fee may be transferred once to a new available date within 6 months of the original session date.

2. Reserving Your Portrait Session
Photography by Rachna accepts a limited number of Portrait Sessions so that every guest receives thoughtful preparation and personal attention. Reservation Payments and gift certificates are nonrefundable unless otherwise stated in writing or required by law.

3. Weather & Unforeseen Circumstances
Photography by Rachna reserves the right to adjust the time, location, or date of an outdoor Portrait Session when weather or circumstances beyond our reasonable control may affect safety, the experience, or the quality of the portraits.

4. Who May Join Your Session
Portrait Sessions include the participants confirmed at the time of booking. Immediate family members are included where applicable to the selected experience. Extended family members may be arranged in advance for an additional fee.

5. Copyright & Image Usage
Photography by Rachna retains copyright to all photographs created during the Portrait Session in accordance with applicable United States copyright law.

6. Studio Address
Rachna Randev Photography, LLC · 24 Suffolk Lane, Tenafly, New Jersey 07670`,
  newsletter_enabled: true,
  newsletter_delay_ms: 3000,
  newsletter_brand: 'PHOTOGRAPHY BY RACHNA',
  newsletter_title: 'Letters from the Atelier',
  newsletter_description:
    'A thoughtful note from our atelier, sharing seasonal portrait releases, studio stories, inspiration, and first access to special dates.',
  newsletter_cta_label: 'RECEIVE THE LETTERS →',
  newsletter_privacy_note: 'Thoughtfully sent. Unsubscribe anytime.',
  newsletter_success_message: 'Thank you for subscribing. Welcome to Letters from the Atelier.',
  seo_title: 'Holiday Mini Sessions 2026 | Photography by Rachna',
  seo_description:
    'Book your Holiday Mini Session with Photography by Rachna in Tenafly, NJ. November 29 & December 5, 2026. A Vogue-inspired holiday portrait experience.'
};

export const DEFAULT_SECTIONS = [
  {
    id: 'sec_hero',
    page_slug: PAGE_SLUG,
    section_type: 'hero',
    title: 'Hero Banner',
    orientation: 'image-top',
    sort_order: 0,
    is_visible: true,
    background_style: 'cream',
    content: {
      anchor_id: 'experience',
      year_tag: '2026',
      heading: 'Holiday Mini Sessions',
      days_tag: '2 Days Only',
      dates_headline: 'November 29th & December 5th',
      dates_subheadline: 'at Tenafly, New Jersey',
      paragraphs: [
        'Your holiday portraits, with a little more magic.',
        "This year, let's move beyond the ordinary holiday photograph. Think beautifully styled portraits, elegant holiday settings, flattering light, and the people you love looking and feeling their very best.",
        'At Photography by Rachna, every portrait is thoughtfully guided, bringing together the elegance of an editorial photoshoot with the warmth and connection of your family.'
      ],
      highlight_note: "A little Vogue. A lot of heart. And a holiday card they'll remember.",
      image_desktop: holidayTestimonial1Img,
      image_mobile: holidayTestimonial1Img,
      image_alt: 'Holiday Mini Sessions 2026 Cover',
      image_caption: '',
      cta_visible: true,
      cta_label: 'Reserve Now',
      cta_url: '#dates',
      cta_new_tab: false,
      cta_style: 'primary'
    }
  },
  {
    id: 'sec_unforgettable',
    page_slug: PAGE_SLUG,
    section_type: 'editorial',
    title: 'Unforgettable Story',
    orientation: 'image-top',
    sort_order: 1,
    is_visible: true,
    background_style: 'ivory',
    content: {
      anchor_id: 'unforgettable',
      script_badge: 'Unposed. Unhurried.',
      heading: 'UNFORGETTABLE',
      paragraphs: [
        "This year, let's move beyond the ordinary holiday photograph. Think beautifully styled portraits, elegant holiday settings, flattering light, and the people you love looking and feeling their very best.",
        'At Photography by Rachna, every detail is thoughtfully taken care of, so you can relax, enjoy being together, and let us capture the moments that make your family yours.'
      ],
      italic_note: "A little Vogue. A lot of heart. And a holiday card they'll remember.",
      image_desktop: '',
      image_mobile: '',
      image_alt: '',
      image_caption: '',
      cta_visible: false,
      cta_label: 'Reserve Session',
      cta_url: '#dates',
      cta_new_tab: false,
      cta_style: 'primary'
    }
  },
  {
    id: 'sec_offer',
    page_slug: PAGE_SLUG,
    section_type: 'split_offer',
    title: 'Holiday Mini Offer ($599)',
    orientation: 'image-left',
    sort_order: 2,
    is_visible: true,
    background_style: 'cream',
    content: {
      anchor_id: 'dates',
      heading: 'HOLIDAY MINI SESSIONS 2026',
      subheading: 'A Vogue-inspired holiday portrait experience',
      price: '$599',
      bullet_items: [
        'A 30-minute family portrait experience at our Tenafly atelier',
        'Professional hair and makeup',
        'A personal wardrobe and styling guide sent before your session',
        'Beautifully styled holiday settings',
        'Expert posing and portrait guidance',
        '10 high-resolution, artistically retouched digital portraits',
        'Additional digital portraits available at $200 each (Buy 3, Get 1 Complimentary)',
        'Fine-art prints and timeless artwork available to order',
        'Memories for life!'
      ],
      schedule_label: 'Two Selected Dates & Locations',
      schedule_items: [
        { date: 'Sunday, November 29:', location: 'Tenafly, NJ Atelier' },
        { date: 'Saturday, December 5:', location: 'Tenafly, NJ Atelier' }
      ],
      image_desktop: holidayTestimonial2Img,
      image_mobile: holidayTestimonial2Img,
      image_alt: '30-Minute Holiday Mini Sessions',
      image_caption: '',
      cta_visible: true,
      cta_label: 'Reserve Now',
      cta_url: 'mailto:photographybyrachna@gmail.com?subject=Holiday%20Mini%20Session%202026',
      cta_new_tab: false,
      cta_style: 'primary'
    }
  },
  {
    id: 'sec_portfolio',
    page_slug: PAGE_SLUG,
    section_type: 'portfolio',
    title: 'Portfolio Gallery',
    orientation: 'image-top',
    sort_order: 3,
    is_visible: true,
    background_style: 'white',
    content: {
      anchor_id: 'portfolio',
      eyebrow: 'A Holiday Legacy',
      heading: 'PORTFOLIO',
      items: [
        { id: 'p1', desktop: holidayTestimonial1Img, mobile: holidayTestimonial1Img, alt: 'Holiday family portrait in atelier setting', title: 'Holiday Studio Portrait' },
        { id: 'p2', desktop: holidayTestimonial2Img, mobile: holidayTestimonial2Img, alt: 'Holiday family portrait with daughter in gold dress', title: 'Holiday Elegance' },
        { id: 'p3', desktop: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-14-scaled.jpg', mobile: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-14-scaled.jpg', alt: 'Candid moments of connection during holiday session', title: 'Candid Holiday Moments' },
        { id: 'p4', desktop: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-6-scaled.jpg', mobile: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-6-scaled.jpg', alt: 'Holiday family portrait with festive wreath styling', title: 'Festive Atelier Atmosphere' },
        { id: 'p5', desktop: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-13-scaled.jpg', mobile: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-13-scaled.jpg', alt: 'Mother and child holiday mini portrait session', title: 'Mother & Child Holiday Mini' },
        { id: 'p6', desktop: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-15-scaled.jpg', mobile: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-15-scaled.jpg', alt: 'Joyful holiday portraits in atelier setting', title: 'Studio Holiday Joy' },
        { id: 'p7', desktop: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-11-scaled.jpg', mobile: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-11-scaled.jpg', alt: 'Timeless holiday family photography', title: 'Timeless Holiday Portrait' },
        { id: 'p8', desktop: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-9-scaled.jpg', mobile: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-9-scaled.jpg', alt: 'Couple portrait during holiday session', title: 'Golden Holiday Glow' },
        { id: 'p9', desktop: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-5-scaled.jpg', mobile: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Fall-5-scaled.jpg', alt: 'Authentic and unhurried holiday family portrait', title: 'Unhurried Holiday Family' }
      ],
      cta_visible: false,
      cta_label: 'Book Your Session',
      cta_url: '#dates',
      cta_new_tab: false,
      cta_style: 'primary'
    }
  },
  {
    id: 'sec_traditions',
    page_slug: PAGE_SLUG,
    section_type: 'split_story',
    title: 'Embrace Traditions',
    orientation: 'image-left',
    sort_order: 4,
    is_visible: true,
    background_style: 'ivory',
    content: {
      anchor_id: 'traditions',
      eyebrow: 'A Holiday Legacy',
      heading: 'EMBRACE TRADITIONS',
      lead_paragraph:
        'Every holiday season, we gather, celebrate, and create memories with the people who mean the most to us. At Photography by Rachna, we turn these moments into beautifully styled family portraits that become part of your holiday traditions.',
      quote: '“Because the most beautiful part of the holidays is the people we share them with.”',
      body_paragraph:
        'The children grow, traditions evolve, and every Christmas looks a little different. Imagine having a portrait from each year, a beautiful reminder of how your family has grown and all the love that has remained.',
      callout_text:
        '“Long after the holiday cards have been sent, these portraits will still be bringing smiles to the people who love you most.”',
      image_desktop: holidayTestimonial2Img,
      image_mobile: holidayTestimonial2Img,
      image_alt: 'Embrace Traditions Holiday Portrait',
      image_caption: 'Portraits crafted to live on your walls for generations',
      cta_visible: false,
      cta_label: 'Reserve Your Spot',
      cta_url: '#dates',
      cta_new_tab: false,
      cta_style: 'primary'
    }
  },
  {
    id: 'sec_testimonials',
    page_slug: PAGE_SLUG,
    section_type: 'testimonials',
    title: 'Kind Words Testimonials',
    orientation: 'image-top',
    sort_order: 5,
    is_visible: true,
    background_style: 'white',
    content: {
      anchor_id: 'testimonials',
      eyebrow: 'Kind words from our guests',
      heading: 'KIND WORDS',
      testimonials: [
        {
          id: 't1',
          image: holidayTestimonial1Img,
          alt: 'Lily holiday portrait session with family and puppy',
          headline: "“A portrait experience we'll cherish forever.”",
          quote:
            "We had such a wonderful experience with Rachna! From the moment we arrived, we were warmly welcomed into a cozy, relaxing studio that made us feel completely at ease. She guided us through every detail – from outfit planning to posing – making the entire process effortless and stress-free. Her makeup artist, Bianca, made me feel beautiful and confident. Rachna's professionalism and warmth turned our session into a joyful, memorable experience. These portraits are truly timeless – memories we'll cherish forever.",
          author: '— LILY'
        },
        {
          id: 't2',
          image: holidayTestimonial2Img,
          alt: 'Family holiday session with daughter in gold dress',
          headline: '“From stressful to joyful — an unforgettable family experience!”',
          quote:
            "What an amazing family photography session with Rachna! Not only is she very professional and talented, but also so warm, kind, and patient! She's organized and planned everything out seamlessly, so that the session ran smoothly. Even my temper tantrum throwing 2 year old had a great time! She guided me on poses and hand placement, which was much needed. With other photo sessions we've done in the past, it was always stressful and a relief once it was over. With Rachna, it was quite the opposite. It was so much fun and it wasn't until now that we realized photo shoots could be such an incredible experience! I highly recommend her to all of my friends and family.",
          author: '— STUDIO GUEST'
        }
      ],
      cta_visible: false,
      cta_label: 'Reserve Your Experience',
      cta_url: '#dates',
      cta_new_tab: false,
      cta_style: 'primary'
    }
  },
  {
    id: 'sec_wall_art',
    page_slug: PAGE_SLUG,
    section_type: 'split_showcase',
    title: 'Timeless Wall Art',
    orientation: 'image-right',
    sort_order: 6,
    is_visible: true,
    background_style: 'cream',
    content: {
      anchor_id: 'wall-art',
      eyebrow: 'Atelier Artwork',
      heading: 'Timeless Wall Art.\nHeirloom Treasures.',
      paragraphs: [
        'Your portraits belong to a lot more than a screen. Each portrait can be transformed into elegant wall art that brings beauty, confidence, and joy into your home.'
      ],
      image_desktop: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Wall-Art-5-scaled.jpg',
      image_mobile: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/09/Wall-Art-6-mobile-scaled.jpg',
      image_alt: 'Timeless Wall Art Heirloom Treasures',
      image_caption: '',
      cta_visible: false,
      cta_label: 'Explore Artwork',
      cta_url: '#dates',
      cta_new_tab: false,
      cta_style: 'secondary'
    }
  },
  {
    id: 'sec_about',
    page_slug: PAGE_SLUG,
    section_type: 'split_showcase',
    title: 'About Rachna',
    orientation: 'image-left',
    sort_order: 7,
    is_visible: true,
    background_style: 'ivory',
    content: {
      anchor_id: 'about',
      script_badge: 'About',
      eyebrow: 'RACHNA',
      heading: 'Oh Hey! I am Rachna.',
      paragraphs: [
        'My name means… CREATION. I strive to live up to my name everyday by creating something beautiful out of everything that I put my hands on—be it plating a dish, working on a painting or creating an image of you for YOU!',
        'As a mother of two girls, I understand time flies… Children grow fast. I understand the value of making memories and building a legacy. The first time I took my girls for a professional photo shoot was when they were One and Three. I fell in love with photography and the process of creating professional portraits! The walls of my home are adorned with beautiful family photos of us over the years. They serve as a constant reminder of our love and precious bonds.'
      ],
      signoff_label: 'Love,',
      signature: 'Rachna',
      image_desktop: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/07/PortraitsBySudha-Rachna-31-scaled.jpg',
      image_mobile: 'https://lavenderblush-kudu-408789.hostingersite.com/wp-content/uploads/2026/07/PortraitsBySudha-Rachna-31-scaled.jpg',
      image_alt: 'Rachna holding camera in portrait atelier',
      image_caption: '',
      cta_visible: false,
      cta_label: 'Connect with Rachna',
      cta_url: 'mailto:photographybyrachna@gmail.com',
      cta_new_tab: false,
      cta_style: 'secondary'
    }
  }
];

export const SECTION_TEMPLATES = [
  {
    key: 'media_left',
    group: 'media',
    title: 'Left Image + Right Text',
    description: '2-column layout with photo on the left and copy + button on the right.',
    orientation: 'image-left',
    section_type: 'custom_media_text'
  },
  {
    key: 'media_right',
    group: 'media',
    title: 'Right Image + Left Text',
    description: '2-column layout with copy + button on the left and photo on the right.',
    orientation: 'image-right',
    section_type: 'custom_media_text'
  },
  {
    key: 'media_top',
    group: 'media',
    title: 'Top Image + Text Below',
    description: 'Centered editorial section with a wide image above your headline and text.',
    orientation: 'image-top',
    section_type: 'custom_media_text'
  },
  {
    key: 'media_bottom',
    group: 'media',
    title: 'Top Text + Image Below',
    description: 'Centered editorial section with headline and text above a wide image.',
    orientation: 'image-bottom',
    section_type: 'custom_media_text'
  },
  {
    key: 'editorial',
    group: 'more',
    title: 'Editorial Story Block',
    description: 'Typography-first luxury story card with optional script accent and image.',
    orientation: 'image-top',
    section_type: 'editorial'
  },
  {
    key: 'offer',
    group: 'more',
    title: 'Offer & Pricing Section',
    description: 'Session package section with price, checklist bullets, schedule dates & button.',
    orientation: 'image-left',
    section_type: 'split_offer'
  },
  {
    key: 'portfolio',
    group: 'more',
    title: 'Portfolio Gallery Grid',
    description: 'Multi-photo gallery grid with add/remove/upload controls.',
    orientation: 'image-top',
    section_type: 'portfolio'
  },
  {
    key: 'testimonials',
    group: 'more',
    title: 'Testimonials Section',
    description: 'Side-by-side client testimonial cards with portrait photo and quote.',
    orientation: 'image-top',
    section_type: 'testimonials'
  }
];

export function generateSectionId(prefix = 'sec') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createNewSectionFromTemplate(templateKey, sortOrder = 0) {
  const id = generateSectionId('sec');
  const anchor = `section-${Date.now().toString(36).slice(-4)}`;

  if (['media_left', 'media_right', 'media_top', 'media_bottom'].includes(templateKey)) {
    const orientationMap = {
      media_left: 'image-left',
      media_right: 'image-right',
      media_top: 'image-top',
      media_bottom: 'image-bottom'
    };
    const labelMap = {
      media_left: 'New Left Image Section',
      media_right: 'New Right Image Section',
      media_top: 'New Top Image Section',
      media_bottom: 'New Bottom Image Section'
    };
    return {
      id,
      page_slug: PAGE_SLUG,
      section_type: 'custom_media_text',
      title: labelMap[templateKey],
      orientation: orientationMap[templateKey],
      sort_order: sortOrder,
      is_visible: true,
      background_style: sortOrder % 2 === 0 ? 'white' : 'ivory',
      content: {
        anchor_id: anchor,
        eyebrow: 'Featured Highlight',
        script_badge: '',
        heading: 'Add Your Section Headline',
        subheading: '',
        paragraphs: [
          'Share your story, highlight a seasonal offering, or guide guests toward their next step. You can switch this section between Left Image, Right Image, Top Image, and Bottom Image at any time.'
        ],
        bullet_items: [],
        quote: '',
        callout_text: '',
        image_desktop: holidayTestimonial1Img,
        image_mobile: holidayTestimonial1Img,
        image_alt: 'Featured portrait section',
        image_caption: '',
        cta_visible: true,
        cta_label: 'Learn More',
        cta_url: '#dates',
        cta_new_tab: false,
        cta_style: 'primary'
      }
    };
  }

  if (templateKey === 'editorial') {
    return {
      id,
      page_slug: PAGE_SLUG,
      section_type: 'editorial',
      title: 'New Editorial Story',
      orientation: 'image-top',
      sort_order: sortOrder,
      is_visible: true,
      background_style: 'ivory',
      content: {
        anchor_id: anchor,
        script_badge: 'A Seasonal Note',
        heading: 'YOUR STORY TITLE',
        paragraphs: [
          'Write your editorial narrative here. This section shines for brand stories, announcements, and seasonal reflections.'
        ],
        italic_note: 'Thoughtfully crafted for timeless memories.',
        image_desktop: '',
        image_mobile: '',
        image_alt: '',
        image_caption: '',
        cta_visible: true,
        cta_label: 'Reserve Now',
        cta_url: '#dates',
        cta_new_tab: false,
        cta_style: 'primary'
      }
    };
  }

  if (templateKey === 'offer') {
    return {
      id,
      page_slug: PAGE_SLUG,
      section_type: 'split_offer',
      title: 'New Offer / Package',
      orientation: 'image-left',
      sort_order: sortOrder,
      is_visible: true,
      background_style: 'cream',
      content: {
        anchor_id: anchor,
        heading: 'SIGNATURE PACKAGE',
        subheading: 'Curated seasonal portrait experience',
        price: '$499',
        bullet_items: [
          'Pre-session consultation and styling guide',
          '30-minute guided portrait session',
          '10 high-resolution retouched digital images'
        ],
        schedule_label: 'Available Dates',
        schedule_items: [
          { date: 'Date Option 1:', location: 'Tenafly, NJ Atelier' }
        ],
        image_desktop: holidayTestimonial2Img,
        image_mobile: holidayTestimonial2Img,
        image_alt: 'Portrait session package',
        image_caption: '',
        cta_visible: true,
        cta_label: 'Reserve This Package',
        cta_url: 'mailto:photographybyrachna@gmail.com',
        cta_new_tab: false,
        cta_style: 'primary'
      }
    };
  }

  if (templateKey === 'portfolio') {
    return {
      id,
      page_slug: PAGE_SLUG,
      section_type: 'portfolio',
      title: 'New Portfolio Gallery',
      orientation: 'image-top',
      sort_order: sortOrder,
      is_visible: true,
      background_style: 'white',
      content: {
        anchor_id: anchor,
        eyebrow: 'Curated Works',
        heading: 'FEATURED GALLERY',
        items: [
          { id: generateSectionId('img'), desktop: holidayTestimonial1Img, mobile: holidayTestimonial1Img, alt: 'Gallery portrait 1', title: 'Portrait 01' },
          { id: generateSectionId('img'), desktop: holidayTestimonial2Img, mobile: holidayTestimonial2Img, alt: 'Gallery portrait 2', title: 'Portrait 02' },
          { id: generateSectionId('img'), desktop: holidayTestimonial1Img, mobile: holidayTestimonial1Img, alt: 'Gallery portrait 3', title: 'Portrait 03' }
        ],
        cta_visible: false,
        cta_label: 'View More',
        cta_url: '#dates',
        cta_new_tab: false,
        cta_style: 'secondary'
      }
    };
  }

  // testimonials
  return {
    id,
    page_slug: PAGE_SLUG,
    section_type: 'testimonials',
    title: 'New Testimonials Block',
    orientation: 'image-top',
    sort_order: sortOrder,
    is_visible: true,
    background_style: 'white',
    content: {
      anchor_id: anchor,
      eyebrow: 'Kind words from our guests',
      heading: 'CLIENT PRAISE',
      testimonials: [
        {
          id: generateSectionId('t'),
          image: holidayTestimonial1Img,
          alt: 'Client portrait testimonial',
          headline: '“An unforgettable experience from start to finish.”',
          quote: 'Share a warm quote from one of your delighted portrait clients right here.',
          author: '— CLIENT NAME'
        }
      ],
      cta_visible: false,
      cta_label: 'Reserve Now',
      cta_url: '#dates',
      cta_new_tab: false,
      cta_style: 'primary'
    }
  };
}

export function duplicateSectionObject(section, newSortOrder) {
  const clonedContent = JSON.parse(JSON.stringify(section.content || {}));
  if (clonedContent.anchor_id) {
    clonedContent.anchor_id = `${clonedContent.anchor_id}-copy-${Date.now().toString(36).slice(-3)}`;
  }
  return {
    ...section,
    id: generateSectionId('sec'),
    title: `${section.title} (Copy)`,
    sort_order: newSortOrder,
    content: clonedContent,
    created_at: undefined,
    updated_at: undefined
  };
}
