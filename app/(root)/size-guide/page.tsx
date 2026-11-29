import type { Metadata } from 'next';
import InfoPage, { InfoSection } from '@/components/shared/InfoPage';

export const metadata: Metadata = { title: 'Size Guide' };

// CONFIRM: replace with Matchella's own garment measurements
const women = [
    { size: 'XS', bust: '78–82', waist: '60–64', hip: '86–90' },
    { size: 'S', bust: '83–87', waist: '65–69', hip: '91–95' },
    { size: 'M', bust: '88–92', waist: '70–74', hip: '96–100' },
    { size: 'L', bust: '93–99', waist: '75–81', hip: '101–107' },
    { size: 'XL', bust: '100–106', waist: '82–88', hip: '108–114' },
];
const kids = [
    { size: '2–3Y', height: '92–98', chest: '52–54' },
    { size: '4–5Y', height: '104–110', chest: '55–58' },
    { size: '6–7Y', height: '116–122', chest: '59–62' },
    { size: '8–9Y', height: '128–134', chest: '63–67' },
];

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
    return (
        <div className="overflow-x-auto rounded-2xl border border-espresso-900/10">
            <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="bg-oat-100 text-espresso-900">
                    <tr>{head.map((h) => <th key={h} className="px-4 py-3 font-bold">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-espresso-900/10">
                    {rows.map((r) => (
                        <tr key={r[0]}>{r.map((c, i) => <td key={i} className={`px-4 py-3 ${i === 0 ? 'font-bold text-espresso-900' : ''}`}>{c}</td>)}</tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default function SizeGuidePage() {
    return (
        <InfoPage
            eyebrow="Help"
            title="Size"
            accent="guide."
            intro="Our pajamas have a relaxed, comfortable fit. If you are between sizes, choose the bigger one for a looser feel. All measurements are body measurements in centimetres."
        >
            <InfoSection title="Women">
                <Table head={['Size', 'Bust (cm)', 'Waist (cm)', 'Hip (cm)']} rows={women.map((w) => [w.size, w.bust, w.waist, w.hip])} />
            </InfoSection>
            <InfoSection title="Kids">
                <Table head={['Age', 'Height (cm)', 'Chest (cm)']} rows={kids.map((k) => [k.size, k.height, k.chest])} />
                <p>Kids&apos; sets are designed to fit snugly for comfort and safety while sleeping.</p>
            </InfoSection>
            <InfoSection title="How to measure">
                <ul>
                    <li><strong>Bust / chest:</strong> around the fullest part, keeping the tape level.</li>
                    <li><strong>Waist:</strong> around the narrowest part of your waist.</li>
                    <li><strong>Hip:</strong> around the fullest part of your hips.</li>
                    <li><strong>Height (kids):</strong> standing straight without shoes.</li>
                </ul>
            </InfoSection>
        </InfoPage>
    );
}
