const features = [
  { title: 'Baked daily', body: 'Everything leaves the oven the same morning you buy it.' },
  { title: 'Local flour', body: 'We use stone-ground flour from farms nearby.' },
  { title: 'Free delivery', body: 'Orders over ₹500 are delivered free within the city.' },
];

export default function Features() {
  return (
    <section id="menu" className="grid gap-6 px-8 pb-20 md:grid-cols-3">
      {features.map((f) => (
        <div key={f.title} className="rounded-xl bg-white p-6 shadow">
          <h3 className="text-lg font-semibold">{f.title}</h3>
          <p className="mt-2 text-sm text-stone-600">{f.body}</p>
        </div>
      ))}
    </section>
  );
}
