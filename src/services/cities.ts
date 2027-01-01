import 'server-only';

/**
 * What the cities that answered gave: one that fails goes to the log and does not take the others away.
 * Throws when none answered.
 */
export const readEachCity = async <Data>(
    label: string,
    cities: string[],
    read: (city: string) => Promise<Data>
): Promise<Data[]> => {
    const settled = await Promise.allSettled(cities.map(read));
    const answered = settled.flatMap((result) => {
        if (result.status === 'fulfilled') return [result.value];
        console.error(`${label}:`, result.reason);
        return [];
    });
    if (answered.length === 0) throw new Error(`${label}: no city answered`);
    return answered;
};
