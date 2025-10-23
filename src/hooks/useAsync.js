import { useCallback, useState, useReducer } from 'react'
export function useAsync(fn, deps=[]){
  const [loading,setLoading] = useState(false)
  const [error,setError] = useState(null)
  const [data, setData] = useState(null);
  const run = useCallback(async (...args)=>{
    setLoading(true); setError(null)
    try { 
      const response = await fn(...args);
      setData(response);
      return response;
    }
    catch(e){ setError(e); throw e }
    finally { setLoading(false) }
  }, deps)
  return { run, loading, error, data }
}

const stateReducer = (state, action) => {
  switch (action.type) {
    case 'loading':
      return { ...state, loading: true, error: null };
    case 'success':
      return { ...state, loading: false, error: null, data: action.data };
    case 'error':
      return { ...state, loading: false, error: action.error };
    default:
      return state;
  }
};

export function useAsyncFn(fn, deps = []) {
  const [state, dispatch] = useReducer(stateReducer, { loading: false, error: null, data: null });

  const run = useCallback(async (...args) => {
    dispatch({ type: 'loading' });
    try {
      const response = await fn(...args);
      dispatch({ type: 'success', data: response });
      return response;
    } catch (e) {
      dispatch({ type: 'error', error: e });
      throw e;
    }
  }, deps);

  return [state, run];
}
