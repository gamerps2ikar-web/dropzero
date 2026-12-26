// Descobre se o aparelho é fraco, antes de criar qualquer coisa: disso depende o que nem vale a pena montar nele.
const T = window.THREE, le = k => { try { return localStorage.getItem(k); } catch { return null; } };
const placa = () => { try { const g = document.createElement('canvas').getContext('webgl'); if (!g) return ''; const e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } };
const nome = placa().replace(/^ANGLE \((.*)\)$/, '$1').replace(/^[^,]*, /, '').replace(/, (OpenGL|Vulkan|D3D).*$/i, '').slice(0, 60);
// placas de celular antigo ou de entrada
const FRACAS = /Adreno.*? ([2-4]\d\d|50\d|51\d)\b|Mali-(4\d\d|T[6-8]\d\d|G31|G51)\b|PowerVR.*(SGX|GE8|GX6|G6\d\d\d)|Vivante|VideoCore|Tegra/i;
const quis = le('grafico');
// quem escolheu o gráfico à mão manda; senão vale o que o jogo aprendeu nesse aparelho, ou a placa dele
export const aparelho = { placa: nome, fraco: quis === 'turbo' || (!quis || quis === 'leve' && le('dz_manual') !== '1') && (le('dz_fraco') === '1' || FRACAS.test(nome) || navigator.deviceMemory <= 2) };
// tinta comum: no aparelho fraco sem o brilho, que é conta a mais em cada ponto da tela
export const tinta = op => { if (!aparelho.fraco) return new T.MeshStandardMaterial(op); const { roughness, metalness, ...o } = op; return new T.MeshLambertMaterial(o); };
