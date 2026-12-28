import 'server-only';
import { fetchJson, fetchWithTimeout } from '@/helpers/http';
import { aristonPlantSchema } from '../types/upstream';
import type { HeatingData } from '../types/api';

const LOGIN_URL = 'https://www.ariston-net.remotethermo.com/R2/Account/Login?returnUrl=%2FR2%2FHome';
const PLANT_URL = 'https://www.ariston-net.remotethermo.com/R2/PlantHome/GetData/A8032A1A96D4?umsys=si';
const PLANT_QUERY =
    '{"features":{"zones":[{"num":1,"name":"Planta superior","roomSens":false,"geofenceDeroga":false,"virtInfo":null,"isHidden":false},{"num":2,"name":"Salón","roomSens":true,"geofenceDeroga":false,"virtInfo":null,"isHidden":false},{"num":3,"name":"Pasillo","roomSens":true,"geofenceDeroga":false,"virtInfo":null,"isHidden":false},{"num":4,"name":"Habitación","roomSens":true,"geofenceDeroga":false,"virtInfo":null,"isHidden":false},{"num":5,"name":"Habitación 2","roomSens":true,"geofenceDeroga":false,"virtInfo":null,"isHidden":false},{"num":6,"name":"Estudio","roomSens":true,"geofenceDeroga":false,"virtInfo":null,"isHidden":false}],"solar":false,"convBoiler":false,"hpSys":true,"hybridSys":false,"cascadeSys":false,"dhwProgSupported":true,"virtualZones":false,"hasVmc":false,"extendedTimeProg":false,"hasBoiler":false,"commBoiler":false,"pilotSupported":false,"isVmcR2":false,"isEvo2":false,"dhwHidden":false,"dhwBoilerPresent":true,"dhwModeChangeable":true,"hvInputOff":true,"autoThermoReg":true,"hasMetering":true,"weatherProvider":1,"hasFireplace":false,"hasSlp":false,"hasEm20":false,"hasTwoCoolingTemp":false,"bmsActive":false,"hpCascadeSys":false,"hpCascadeConfig":-1,"bufferTimeProgAvailable":false,"distinctHeatCoolSetpoints":false,"hasZoneNames":false,"hasGahp":false,"hydraulicScheme":5,"preHeatingSupported":false,"zigbeeActive":false},"useCache":true,"zone":1,"filter":{"notEssentials":false,"progId":null,"plant":true,"zone":true,"dhw":true}}';

/**
 * Shorter than what a session of Ariston lasts. Every login uses the real account of the owner and this API is
 * public, so without a session to reuse anybody could get the account blocked by asking many times.
 */
const SESSION_TTL_MS = 15 * 60 * 1000;

/** The cookie is a promise, so the requests that arrive during a login wait for it instead of starting another. */
type Session = { cookie: Promise<string>; expiresAt: number; isOpen: boolean };

let session: Session | undefined;

/**
 * The body of the login, or undefined when it is not configured. Never from a `NEXT_PUBLIC_` variable: Next
 * writes those in the code of the browser.
 */
export const heatingCredentials = (): string | undefined => {
    const { HEATING_CREDENTIALS, ARISTON_USER: email, ARISTON_PASSWORD: password } = process.env;
    if (HEATING_CREDENTIALS) return HEATING_CREDENTIALS;
    return email && password
        ? JSON.stringify({ email, password, rememberMe: false, language: 'English_Us' })
        : undefined;
};

const logIn = async (credentials: string): Promise<string> => {
    const response = await fetchWithTimeout(LOGIN_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=UTF-8', 'x-requested-with': 'XMLHttpRequest' },
        body: credentials,
    });
    const cookies = response.headers.get('set-cookie') ?? '';
    const valueOf = (name: string) => cookies.split(`${name}=`)[1]?.split(';')[0];
    const user = valueOf('ar.loggedUser');
    const application = valueOf('.AspNet.ApplicationCookie');

    // Rejected credentials get a 200 too, without cookies.
    if (!user || !application) throw new Error(`Ariston login failed (status ${response.status}): no session cookies`);

    return `ar.loggedUser=${user}; .AspNet.ApplicationCookie=${application}`;
};

/** The session in use, or a new one when there is none, it is too old or it is the `rejected` one. */
const openSession = (credentials: string, rejected?: Session): Session => {
    if (session && session !== rejected && session.expiresAt > Date.now()) return session;

    const opened: Session = { cookie: logIn(credentials), expiresAt: Date.now() + SESSION_TTL_MS, isOpen: false };
    session = opened;
    opened.cookie.then(
        () => {
            opened.isOpen = true;
        },
        // A failed login is not kept: the next request tries again.
        () => {
            if (session === opened) session = undefined;
        }
    );
    return opened;
};

const readPlant = async ({ cookie }: Session): Promise<HeatingData> => {
    const { data } = await fetchJson(PLANT_URL, aristonPlantSchema, {
        method: 'POST',
        headers: { cookie: await cookie },
        body: PLANT_QUERY,
    });
    const temperature = (id: string) => {
        const value = data.items.find((item) => item.id === id)?.value;
        return typeof value === 'number' ? value : 0;
    };
    return { outsideTemp: temperature('OutsideTemp'), zoneMeasuredTemp: temperature('ZoneMeasuredTemp') };
};

/** The temperature outside and inside the house. */
export const readHeating = async (credentials: string): Promise<HeatingData> => {
    const current = openSession(credentials);
    const isReused = current.isOpen;
    try {
        return await readPlant(current);
    } catch (error) {
        if (!isReused) throw error;
        // Ariston can end a session before its time: a new one, once.
        return readPlant(openSession(credentials, current));
    }
};
