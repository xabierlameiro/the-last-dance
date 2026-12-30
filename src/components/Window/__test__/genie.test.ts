import { genieFrames } from '../genie';

const frames = genieFrames(
    { left: 100, top: 50, width: 800, height: 500 },
    { left: 600, top: 640, width: 60, height: 60 },
);
const numbersOf = (value: unknown) => (String(value).match(/-?\d+(\.\d+)?(e-?\d+)?/g) ?? []).map(Number);

/** Where a point of the window is drawn, from its corner. */
const project = (frame: Keyframe, u: number, v: number) => {
    const m = numbersOf(String(frame.transform).replace('matrix3d', '')) as [number, ...number[]];
    const at = (row: number) => m[row]! * u + m[4 + row]! * v + m[12 + row]!;
    return { x: at(0) / at(3), y: at(1) / at(3) };
};

it('starts as the window is', () => {
    expect(project(frames[0]!, 0, 0)).toEqual({ x: 0, y: 0 });
    expect(project(frames[0]!, 800, 500)).toEqual({ x: 800, y: 500 });
});

it('ends inside the icon', () => {
    const last = frames.at(-1)!;
    const points = String(last.clipPath).split(',').map(numbersOf);

    points.forEach(([u, v]) => {
        const { x, y } = project(last, u!, v!);
        expect(x).toBeGreaterThan(499);
        expect(x).toBeLessThan(561);
        expect(y).toBeGreaterThan(570);
        expect(y).toBeLessThan(651);
    });
    expect(last.opacity).toBe(0);
});
