// "PICK YOUR shade." style heading: wide heavy caps + italic serif accent word
export default function SectionHeading({
    eyebrow,
    title,
    accent,
    as: Tag = 'h2',
    className = '',
}: {
    eyebrow?: string;
    title: string;
    accent?: string;
    as?: 'h1' | 'h2';
    className?: string;
}) {
    return (
        <div className={className}>
            {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
            <Tag className="font-wide text-[2rem] leading-[0.95] text-espresso-900 sm:text-5xl">
                {title}
                {accent && <> <span className="font-accent text-[1.1em]">{accent}</span></>}
            </Tag>
        </div>
    );
}
