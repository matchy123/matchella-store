import 'server-only';
import { NextResponse } from 'next/server';

// An error with a message that is safe to show to shoppers
export class StoreError extends Error {
    constructor(message: string, public status = 400) {
        super(message);
    }
}

// Turns errors into JSON responses; unexpected errors are logged and hidden from shoppers
export function errorResponse(err: unknown) {
    if (err instanceof StoreError) return NextResponse.json({ message: err.message }, { status: err.status });
    console.error(err);
    return NextResponse.json({ message: 'Something went wrong. Please try again.' }, { status: 500 });
}
