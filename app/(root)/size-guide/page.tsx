import type { Metadata } from 'next';
import InfoPage, { InfoSection } from '@/components/shared/InfoPage';

export const metadata: Metadata = { title: 'Size Guide' };

// CONFIRM: replace with Matchella's own garment measurements
const women = [
    { size: 'M', bust: '88–92', waist: '70–74', hip: '96–100' },
    { size: 'L', bust: '93–99', waist: '75–81', hip: '101–107' },
    { size: 'XL', bust: '100–106', waist: '82–88', hip: '108–114' },
    { size: 'XXL', bust: '107–113', waist: '89–95', hip: '115–121' },
];
const kids = [
    { size: '10', height: '134–140', chest: '66–70' },
    { size: '12', height: '146–152', chest: '72–76' },
    { size: '14', height: '158–164', chest: '78–82' },
    { size: '16', height: '164–170', chest: '84–88' },
];

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
    return (
        <div className="overflow-x-auto rounded-2xl border border-espresso-900/10">
            <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-oat-100 text-espresso-900">
                    <tr>{head.map((h) => <th key={h} className="px-2.5 py-3 font-bold sm:px-4">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-espresso-900/10">
                    {rows.map((r) => (
                        <tr key={r[0]}>{r.map((c, i) => <td key={i} className={`whitespace-nowrap px-2.5 py-3 sm:px-4 ${i === 0 ? 'font-bold text-espresso-900' : ''}`}>{c}</td>)}</tr>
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
                <Table head={['Size', 'Bust', 'Waist', 'Hip']} rows={women.map((w) => [w.size, w.bust, w.waist, w.hip])} />
            </InfoSection>
            <InfoSection title="Kids">
                <Table head={['Size', 'Height', 'Chest']} rows={kids.map((k) => [k.size, k.height, k.chest])} />
                <p>Kids&apos; sets come in sizes 10, 12, 14 and 16.</p>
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
