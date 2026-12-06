
import exec from 'k6/execution';

export function generateUniqueUser() {
    const uniqueId = [
        Date.now(),
        exec.vu.idInTest,
        exec.scenario.iterationInTest,
        Math.random().toString(36).substring(2, 10)
    ].join('_');

    return {
        name: `Usuario Teste ${uniqueId}`,
        email: `usuario_${uniqueId}@teste.com`,
        password: 'Teste@123456'
    };
}
