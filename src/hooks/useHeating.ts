import useWidget from './useWidget';
import type { HeatingData } from '../types/api';

const initialValues: HeatingData = {
    outsideTemp: 0,
    zoneMeasuredTemp: 0,
};

const useHeating = () => {
    const { data = initialValues, error, loading } = useWidget('heating');
    return { data, error, loading };
};

export default useHeating;
