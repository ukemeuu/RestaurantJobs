// Static job listings — shown on the homepage, jobs page and job details
// even when Supabase is unavailable (the original Supabase project
// sjnfmglvaugydytncgsy belongs to a lost Google account and no longer
// resolves). When a NEW Supabase project is created (see
// NEW_DATABASE_SETUP.md), insert copies of these rows into `jobs` and
// delete them from this file to avoid duplicates — the listing pages
// already de-duplicate DB rows that match a static title + location.

export const APPLY_EMAIL = 'applications@restaurantjobs.co.ke';

const COMPANY = 'Pot of Jollof Kitchen';
const LOCATION = 'Woodvale, Westlands, Nairobi';

function applyText(role) {
    return `\n\nHOW TO APPLY\nEmail your CV and a short introduction to ${APPLY_EMAIL} with the subject line "${role} – ${COMPANY} application". Please include the role you are applying for in your email. Shortlisted candidates will be contacted for an interview.`;
}

export const STATIC_JOBS = [
    {
        id: 'pot-of-jollof-chef',
        title: `Chefs – ${COMPANY}`,
        company: COMPANY,
        location: LOCATION,
        type: 'Full-time',
        experience_level: 'Mid',
        salary_min: null,
        salary_max: null,
        status: 'published',
        source: 'static',
        logo_url: 'https://restaurantjobs.co.ke/logos/poj_logo_round.png',
        features: { highlight: true },
        apply_email: APPLY_EMAIL,
        created_at: '2026-12-30T00:00:00Z',
        description: `${COMPANY} is opening soon in Woodvale, Westlands, Nairobi, and we are hiring Chefs to join the opening team.\n\nYou will prepare our signature jollof and main dishes to a consistent, high standard, help set up the kitchen before opening, and ensure every plate that leaves the pass is hot, fresh and flavourful. You will also support food safety and hygiene standards, manage your station, and help train kitchen assistants.\n\nRequirements:\n• Proven experience as a Chef in a busy restaurant or hotel kitchen\n• Strong knowledge of jollof and West African dishes is a strong advantage\n• Good understanding of food hygiene and kitchen safety\n• Ability to work well in a team during busy service\n• Available to start before opening\n\nSalary: negotiable, based on experience.` + applyText('Chefs'),
    },
    {
        id: 'pot-of-jollof-waiter',
        title: `Waiters – ${COMPANY}`,
        company: COMPANY,
        location: LOCATION,
        type: 'Full-time',
        experience_level: 'Entry',
        salary_min: null,
        salary_max: null,
        status: 'published',
        source: 'static',
        logo_url: 'https://restaurantjobs.co.ke/logos/poj_logo_round.png',
        features: { highlight: true },
        apply_email: APPLY_EMAIL,
        created_at: '2026-12-30T00:00:00Z',
        description: `${COMPANY} is opening soon in Woodvale, Westlands, Nairobi, and we are hiring Waiters to join the opening team.\n\nYou will welcome guests, take orders, serve food and drinks with a smile, and make sure every guest has a warm, memorable dining experience. You will work closely with the kitchen and fellow servers during lunch and dinner service.\n\nRequirements:\n• Friendly, polite and well-presented with good communication skills\n• Previous serving experience is an advantage, but fresh talent with the right attitude is welcome\n• Ability to work weekends and evenings\n• Available to start before opening\n\nSalary: negotiable, based on experience.` + applyText('Waiters'),
    },
    {
        id: 'pot-of-jollof-kitchen-assistant',
        title: `Kitchen Assistants – ${COMPANY}`,
        company: COMPANY,
        location: LOCATION,
        type: 'Full-time',
        experience_level: 'Entry',
        salary_min: null,
        salary_max: null,
        status: 'published',
        source: 'static',
        logo_url: 'https://restaurantjobs.co.ke/logos/poj_logo_round.png',
        features: { highlight: true },
        apply_email: APPLY_EMAIL,
        created_at: '2026-12-30T00:00:00Z',
        description: `${COMPANY} is opening soon in Woodvale, Westlands, Nairobi, and we are hiring Kitchen Assistants to join the opening team.\n\nYou will support the chefs with food preparation, keep stations clean and organised, wash dishes and utensils, receive and store deliveries, and follow hygiene and safety standards at all times. This is a great entry point into a professional kitchen, with room to grow.\n\nRequirements:\n• Hardworking, reliable and eager to learn\n• Good hygiene habits and attention to detail\n• Ability to stand for long periods and work in a busy kitchen\n• Previous kitchen experience is an advantage, not a requirement\n• Available to start before opening\n\nSalary: negotiable, based on experience.` + applyText('Kitchen Assistants'),
    },
];

export function getStaticJob(id) {
    return STATIC_JOBS.find((job) => job.id === id) || null;
}

export function isStaticJobId(id) {
    return STATIC_JOBS.some((job) => job.id === id);
}
