"""Simula partidas para elegir cuántas cartas hay de cada tipo. Uso: python3 herramientas/equilibrio.py

Copia las reglas de src/juego.js: el mazo sigue de una ronda a otra y se cambia entre rondas, si no alcanza
para la más larga posible, o al subir de nivel; el jugador ataca cuando el riesgo de la próxima carta pasa de su umbral.
Cada columna muestra: umbral, nivel medio alcanzado, segundos por partida y % de almas perdidas por la Calavera.
"""
import random
from concurrent.futures import ProcessPoolExecutor

H0, HS, HEAL = 120, 60, .25   # vida del nivel 1, vida extra por nivel, parte que se cura tras un golpe flojo
HERIDA = 2 / 3   # parte de la vida que le queda que debe quitar un golpe para dejarlo herido, sin curarse. 0: se cura siempre


def baraja(ecl, x2, cal, tri, vidas, vor):
    d = [n for n in range(1, 14) for _ in range(4)] + ['mas'] * 4 + ['vida'] * vidas + ['eclipse'] * ecl + ['x2'] * x2 + ['calavera'] * cal + ['tributo'] * tri + ['vortice'] * vor
    random.shuffle(d)
    return d


def alcanza(d, v):
    aparte = sum(c in ('mas', 'x2', 'tributo', 'vida', 'vortice') for c in d)
    return len(d) >= 7 + aparte + v + d.count('vida')  # siete números o seis y la que pierde, más las que salva un corazón


def partida(th, ecl, x2, cal=1, tri=3, sube=.15, salva=True, acumula=True, premio=0, reserva=2, alma=True, vidas=2, confia=True, entre=True, cada=3, vor=3, herida=HERIDA, para=None, pide=0):
    lv, al, t, porcal, perd = 1, 3, 0, 0, 0
    venc = random.randrange(cada)  # las victorias para el chasquido final se acumulan entre partidas
    M = hp = H0
    v = 0  # corazones: se guardan solos, hasta `reserva`, y se gastan cuando hacen falta
    d = baraja(ecl, x2, cal, tri, vidas, vor)
    while al and lv < 30 and t < 3000:
        h, ex, dob, debe = [], 0, 0, 0  # debe: cartas que faltan por el Vórtice; hasta sacarlas no se puede atacar
        if entre and not alcanza(d, v):
            d = baraja(ecl, x2, cal, tri, vidas, vor)
        while True:
            if not entre and len(d) < 8:  # regla anterior: podía cambiar a mitad de una ronda
                d = baraja(ecl, x2, cal, tri, vidas, vor)
            mult = 2 ** (dob if acumula else min(1, dob))
            poder = (sum(h) + ex) * max(1, len(h)) * mult
            r = sum(c in h or c == 'calavera' for c in d) / len(d)
            if h and poder >= hp and not debe:
                break
            if h and r > th and not debe and not (v and confia):  # confia: con un corazón guardado, sigue pidiendo
                break
            if h and para is not None and r > para and poder >= herida * hp and not debe:  # para: ya lo hiere, no arriesga más
                break
            if pide and len(h) >= pide and not debe:  # pide: ataca siempre con esa cantidad de números
                break
            c = d.pop()
            debe = max(0, debe - 1)
            t += 3
            if c == 'mas': ex += 3
            elif c == 'vida':
                if v < reserva: v += 1
                elif alma: al = min(3, al + 1)  # si no cabe, devuelve un alma
            elif c == 'x2': dob += 1
            elif c == 'vortice': debe = 3
            elif c == 'tributo':
                hp += round(sube * M); M = max(M, hp)  # puede pasar del máximo
            elif c == 'eclipse':
                break  # ataca a la fuerza con el poder que haya
            elif c == 'calavera' or c in h:
                if v and (salva or c != 'calavera'):
                    v -= 1
                else:
                    al -= 1; perd += 1; porcal += c == 'calavera'; poder = 0
                    break
            else:
                h.append(c)
                if len(h) == 7:
                    poder = (sum(h) + ex) * 7 * mult * 2
                    break
        fuerte = herida and poder >= herida * hp
        hp -= poder
        t += 4
        if hp <= 0:
            lv += 1; M = hp = H0 + HS * (lv - 1); al = min(3, al + 1); d = baraja(ecl, x2, cal, tri, vidas, vor); venc += 1
            if venc % cada == 0 and random.random() < premio:
                al, v = 3, min(reserva, v + 1)  # destruyó el planeta: almas llenas y un corazón
        elif poder and not fuerte:
            hp = min(M, hp + HEAL * M)
    return lv, t, porcal, perd


def tabla(ecl, x2, n=400, **k):
    out = []
    for th in (.08, .14, .2, .26, .32, .4, 1):
        lv, t, f, p = (sum(x) for x in zip(*[partida(th, ecl, x2, **k) for _ in range(n)]))
        out.append(f'{th:.2f}: {lv/n:4.1f} {t/n:5.0f}s {100*f/max(1,p):3.0f}%')
    return (f'eclipse={ecl} x2={x2} {k or ""}\n   ' + ' | '.join(out))


def caso(k):
    return tabla(**k)


if __name__ == '__main__':
    base = dict(ecl=3, x2=3, premio=.8)
    casos = [base] + [dict(base, **k) for k in (dict(herida=0), dict(herida=.5), dict(para=0), dict(para=0, herida=.5), dict(cada=5), dict(vor=0), dict(vor=1), dict(vor=2), dict(vor=4), dict(tri=0), dict(tri=4), dict(x2=4), dict(ecl=2), dict(vidas=3),
                                                dict(reserva=1), dict(alma=False), dict(confia=False), dict(entre=False))]
    with ProcessPoolExecutor(4) as grupo:  # varios casos a la vez, sin ocupar toda la computadora
        for linea in grupo.map(caso, casos):
            print(linea)
