import Image from 'next/image';

// Matchella logo (script wordmark + shopping bag), cut out from the original artwork.
// "light" is the cream version for dark backgrounds.
export default function Logo({
    variant = 'default',
    className = 'h-12 w-auto',
    priority = false,
}: {
    variant?: 'default' | 'light';
    className?: string;
    priority?: boolean;
}) {
    return (
        <Image
            src={variant === 'light' ? '/brand/matchella-logo-light.png' : '/brand/matchella-logo.png'}
            alt="Matchella"
            width={1011}
            height={556}
            priority={priority}
            className={className}
        />
    );
}
