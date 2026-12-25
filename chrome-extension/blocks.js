// Visual Fix: ready-made elements and sections. Each returns HTML with inline styles
// (so it previews correctly on any site); content.js turns styles into Tailwind
// classes when the site uses Tailwind.
window.VFBlocks = (() => {
  const IMG = (w, h, t) => `https://placehold.co/${w}x${h}/png?text=${encodeURIComponent(t)}`;
  const wrap = (inner, bg) => `<section style="padding:72px 24px;${bg ? `background-color:${bg};` : ''}"><div style="max-width:1100px;margin-left:auto;margin-right:auto;">${inner}</div></section>`;
  const h2 = (t, c) => `<h2 style="font-size:clamp(26px, 4vw, 38px);font-weight:800;line-height:1.2;color:${c.dark};text-align:center;margin:0 0 12px;">${t}</h2>`;
  const sub = (t, c) => `<p style="font-size:17px;line-height:1.6;color:${c.muted};text-align:center;max-width:640px;margin:0 auto 40px;">${t}</p>`;
  const grid = (min) => `display:grid;grid-template-columns:repeat(auto-fit, minmax(${min}px, 1fr));gap:24px;`;
  const card = 'background-color:#ffffff;border-radius:16px;padding:28px;box-shadow:0 1px 3px rgba(0, 0, 0, 0.08), 0 8px 24px rgba(0, 0, 0, 0.06);';
  const btn = (c, label, ghost) => ghost
    ? `<a href="#" style="display:inline-block;background-color:#ffffff;color:${c.dark};padding:14px 28px;border-radius:999px;font-weight:700;text-decoration-line:none;box-shadow:0 0 0 1px #e5e7eb;">${label}</a>`
    : `<a href="#" style="display:inline-block;background-color:${c.brand};color:#ffffff;padding:14px 28px;border-radius:999px;font-weight:700;text-decoration-line:none;">${label}</a>`;

  const ELEMENTS = [
    { id: 'heading', label: 'Heading', icon: 'H', html: (c) => `<h2 style="font-size:32px;font-weight:800;line-height:1.2;color:${c.dark};margin:0 0 12px;">Your heading here</h2>` },
    { id: 'text', label: 'Text', icon: '¶', html: (c) => `<p style="font-size:16px;line-height:1.7;color:${c.muted};margin:0 0 12px;">Write a short paragraph here. Double-click to change the words.</p>` },
    { id: 'button', label: 'Button', icon: '▭', html: (c) => btn(c, 'Click me') },
    { id: 'image', label: 'Image', icon: '▣', html: () => `<img src="${IMG(1200, 675, 'Your image')}" alt="Describe this image" style="width:100%;border-radius:16px;object-fit:cover;">` },
    { id: 'card', label: 'Card', icon: '▢', html: (c) => `<div style="${card}"><h3 style="font-size:20px;font-weight:700;color:${c.dark};margin:0 0 8px;">Card title</h3><p style="font-size:15px;line-height:1.6;color:${c.muted};margin:0;">A short description for this card.</p></div>` },
    { id: 'cols2', label: '2 columns', icon: '◫', html: (c) => `<div style="${grid(260)}">${[1, 2].map((i) => `<div style="${card}"><h3 style="font-size:20px;font-weight:700;color:${c.dark};margin:0 0 8px;">Column ${i}</h3><p style="font-size:15px;line-height:1.6;color:${c.muted};margin:0;">Add your text here.</p></div>`).join('')}</div>` },
    { id: 'cols3', label: '3 columns', icon: '▥', html: (c) => `<div style="${grid(220)}">${[1, 2, 3].map((i) => `<div style="${card}"><h3 style="font-size:20px;font-weight:700;color:${c.dark};margin:0 0 8px;">Column ${i}</h3><p style="font-size:15px;line-height:1.6;color:${c.muted};margin:0;">Add your text here.</p></div>`).join('')}</div>` },
    { id: 'list', label: 'List', icon: '☰', html: (c) => `<ul style="padding-left:20px;margin:0 0 12px;color:${c.muted};line-height:1.9;font-size:16px;"><li>First point</li><li>Second point</li><li>Third point</li></ul>` },
    { id: 'quote', label: 'Quote', icon: '❝', html: (c) => `<blockquote style="margin:0 0 12px;padding:20px 24px;background-color:${c.tint};border-radius:14px;font-size:18px;font-style:italic;line-height:1.6;color:${c.dark};">“A short quote from a happy customer.”</blockquote>` },
    { id: 'divider', label: 'Divider', icon: '—', html: () => `<div style="height:1px;background-color:#e5e7eb;margin-top:24px;margin-bottom:24px;"></div>` },
    { id: 'spacer', label: 'Space', icon: '↕', html: () => `<div style="height:48px;"></div>` },
  ];

  const SECTIONS = [
    { id: 'hero', label: 'Hero', html: (c) => wrap(`<div style="text-align:center;">
      <span style="display:inline-block;background-color:${c.tint};color:${c.brand};font-size:13px;font-weight:700;padding:6px 14px;border-radius:999px;margin-bottom:18px;">New</span>
      <h1 style="font-size:clamp(34px, 6vw, 60px);font-weight:900;line-height:1.08;color:${c.dark};margin:0 0 18px;">A big, clear promise for your visitors</h1>
      <p style="font-size:19px;line-height:1.6;color:${c.muted};max-width:680px;margin:0 auto 32px;">One or two sentences that explain what you offer and why it matters.</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">${btn(c, 'Get started')}${btn(c, 'Learn more', true)}</div></div>`) },
    { id: 'features', label: 'Features', html: (c) => wrap(`${h2('Why people choose us', c)}${sub('Three short reasons, each with a title and one sentence.', c)}
      <div style="${grid(240)}">${['Fast', 'Reliable', 'Friendly'].map((t, i) => `<div style="${card}"><div style="width:44px;height:44px;border-radius:12px;background-color:${c.tint};color:${c.brand};font-weight:800;font-size:18px;display:flex;align-items:center;justify-content:center;margin-bottom:16px;">${i + 1}</div><h3 style="font-size:20px;font-weight:700;color:${c.dark};margin:0 0 8px;">${t}</h3><p style="font-size:15px;line-height:1.6;color:${c.muted};margin:0;">Explain this benefit in one simple sentence.</p></div>`).join('')}</div>`) },
    { id: 'stats', label: 'Numbers', html: (c) => wrap(`<div style="${grid(180)}text-align:center;">${[['500+', 'Happy customers'], ['24/7', 'Support'], ['10', 'Cities'], ['4.9★', 'Rating']].map(([n, l]) => `<div><div style="font-size:40px;font-weight:900;color:${c.brand};">${n}</div><div style="font-size:15px;color:${c.muted};">${l}</div></div>`).join('')}</div>`) },
    { id: 'testimonials', label: 'Testimonials', html: (c) => wrap(`${h2('What our customers say', c)}${sub('Real words from real people build trust.', c)}
      <div style="${grid(260)}">${['Priya S.', 'Rahul M.', 'Anita K.'].map((n) => `<div style="${card}"><p style="font-size:16px;line-height:1.7;color:${c.dark};margin:0 0 16px;">“They made everything simple and stress-free. I would recommend them to anyone.”</p><p style="font-size:14px;font-weight:700;color:${c.brand};margin:0;">${n}</p></div>`).join('')}</div>`, c.soft) },
    { id: 'pricing', label: 'Pricing', html: (c) => wrap(`${h2('Simple pricing', c)}${sub('Pick the plan that fits you. Change any time.', c)}
      <div style="${grid(240)}">${[['Basic', '₹999', false], ['Standard', '₹1,999', true], ['Premium', '₹3,999', false]].map(([n, p, hot]) => `<div style="${card}${hot ? `box-shadow:0 0 0 2px ${c.brand}, 0 8px 24px rgba(0, 0, 0, 0.08);` : ''}"><h3 style="font-size:18px;font-weight:700;color:${c.dark};margin:0 0 6px;">${n}</h3><div style="font-size:36px;font-weight:900;color:${c.dark};margin:0 0 16px;">${p}</div><ul style="padding-left:18px;margin:0 0 24px;color:${c.muted};line-height:1.9;font-size:15px;"><li>Feature one</li><li>Feature two</li><li>Feature three</li></ul>${btn(c, 'Choose plan', !hot)}</div>`).join('')}</div>`) },
    { id: 'faq', label: 'FAQ', html: (c) => wrap(`${h2('Frequently asked questions', c)}${sub('Answer the questions people ask most.', c)}
      <div style="max-width:760px;margin-left:auto;margin-right:auto;">${['How does it work?', 'How much does it cost?', 'Can I cancel any time?'].map((q) => `<details style="${card}padding:18px 22px;margin-bottom:12px;"><summary style="font-size:17px;font-weight:700;color:${c.dark};cursor:pointer;">${q}</summary><p style="font-size:15px;line-height:1.7;color:${c.muted};margin:12px 0 0;">Write a clear, short answer here.</p></details>`).join('')}</div>`) },
    { id: 'cta', label: 'Call to action', html: (c) => wrap(`<div style="background-color:${c.brand};border-radius:24px;padding:48px 32px;text-align:center;">
      <h2 style="font-size:clamp(26px, 4vw, 38px);font-weight:800;color:#ffffff;margin:0 0 12px;">Ready to get started?</h2>
      <p style="font-size:17px;line-height:1.6;color:#ffffff;opacity:0.9;margin:0 auto 28px;max-width:560px;">Tell visitors what to do next, in one line.</p>
      <a href="#" style="display:inline-block;background-color:#ffffff;color:${c.brand};padding:14px 28px;border-radius:999px;font-weight:800;text-decoration-line:none;">Contact us</a></div>`) },
    { id: 'contact', label: 'Contact form', html: (c) => wrap(`${h2('Get in touch', c)}${sub('Send us a message and we will reply soon.', c)}
      <form style="${card}max-width:560px;margin-left:auto;margin-right:auto;display:grid;gap:14px;">
        <input type="text" placeholder="Your name" style="padding:12px 14px;border-radius:10px;background-color:#f9fafb;font-size:15px;box-shadow:0 0 0 1px #e5e7eb;">
        <input type="email" placeholder="Your email" style="padding:12px 14px;border-radius:10px;background-color:#f9fafb;font-size:15px;box-shadow:0 0 0 1px #e5e7eb;">
        <textarea placeholder="Your message" rows="4" style="padding:12px 14px;border-radius:10px;background-color:#f9fafb;font-size:15px;box-shadow:0 0 0 1px #e5e7eb;"></textarea>
        <button type="submit" style="background-color:${c.brand};color:#ffffff;padding:14px 20px;border-radius:999px;font-weight:700;font-size:15px;">Send message</button>
      </form>`) },
    { id: 'gallery', label: 'Gallery', html: (c) => wrap(`${h2('Gallery', c)}${sub('Double-click a picture to replace it with your own.', c)}
      <div style="${grid(220)}">${[1, 2, 3, 4, 5, 6].map((i) => `<img src="${IMG(800, 600, 'Photo ' + i)}" alt="Photo ${i}" style="width:100%;border-radius:14px;object-fit:cover;">`).join('')}</div>`) },
    { id: 'footer', label: 'Footer', html: (c) => `<footer style="background-color:${c.dark};padding:48px 24px 32px;"><div style="max-width:1100px;margin-left:auto;margin-right:auto;">
      <div style="${grid(180)}margin-bottom:32px;">${[['Company', ['About', 'Careers', 'Contact']], ['Help', ['FAQ', 'Support', 'Privacy']], ['Follow', ['Instagram', 'Facebook', 'YouTube']]].map(([t, ls]) => `<div><h4 style="font-size:14px;font-weight:700;color:#ffffff;margin:0 0 12px;">${t}</h4>${ls.map((l) => `<a href="#" style="display:block;font-size:14px;color:#d1d5db;text-decoration-line:none;margin-bottom:8px;">${l}</a>`).join('')}</div>`).join('')}</div>
      <p style="font-size:13px;color:#9ca3af;margin:0;">© ${new Date().getFullYear()} Your company. All rights reserved.</p></div></footer>` },
  ];

  return { ELEMENTS, SECTIONS };
})();
