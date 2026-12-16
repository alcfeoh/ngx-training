import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CartService } from './cart.service';
import { LicensePlate } from './license-plate';

const PLATE_1: LicensePlate = {
  _id: 'plate-1',
  onSale: false,
  picture: 'https://example.com/plate1.jpg',
  title: 'California 2010',
  price: 10,
  year: 2010,
  state: 'CA',
  description: 'A nice plate'
};

const PLATE_2: LicensePlate = {
  _id: 'plate-2',
  onSale: true,
  picture: 'https://example.com/plate2.jpg',
  title: 'New York 2020',
  price: 15,
  year: 2020,
  state: 'NY',
  description: 'Another nice plate'
};

describe('CartService', () => {
  let service: CartService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(CartService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  async function flushMicrotasksAndEffects(): Promise<void> {
    await new Promise<void>(resolve => setTimeout(resolve, 0));
    TestBed.tick();
  }

  async function flushInitialCart(items: LicensePlate[] = []): Promise<void> {
    TestBed.tick();
    const initialReq = httpTesting.expectOne('http://localhost:8000/cart');
    expect(initialReq.request.method).toBe('GET');
    initialReq.flush(items);
    await flushMicrotasksAndEffects();
  }

  it('fetches initial cart contents via GET', async () => {
    await flushInitialCart([PLATE_1]);

    expect(service.cartContents.value()).toEqual([PLATE_1]);
  });

  it('adds a plate via PUT and reloads cart contents once resolved', async () => {
    await flushInitialCart([]);

    service.addToCart(PLATE_1);
    TestBed.tick();

    const putReq = httpTesting.expectOne('http://localhost:8000/cart/plate-1');
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).toBeNull();
    putReq.flush({ result: 'plate-1 added to the cart' });

    await flushMicrotasksAndEffects();
    const reloadReq = httpTesting.expectOne('http://localhost:8000/cart');
    expect(reloadReq.request.method).toBe('GET');
    reloadReq.flush([PLATE_1]);
    await flushMicrotasksAndEffects();

    expect(service.cartMutation.status()).toBe('resolved');
    expect(service.cartContents.value()).toEqual([PLATE_1]);
  });

  it('removes a plate via DELETE and reloads cart contents once resolved', async () => {
    await flushInitialCart([PLATE_1]);

    service.removeFromCart(PLATE_1);
    TestBed.tick();

    const deleteReq = httpTesting.expectOne('http://localhost:8000/cart/plate-1');
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ result: 'plate-1 removed from the cart' });

    await flushMicrotasksAndEffects();
    const reloadReq = httpTesting.expectOne('http://localhost:8000/cart');
    expect(reloadReq.request.method).toBe('GET');
    reloadReq.flush([]);
    await flushMicrotasksAndEffects();

    expect(service.cartMutation.status()).toBe('resolved');
    expect(service.cartContents.value()).toEqual([]);
  });

  it('dispatches a fresh PUT when adding the same plate twice', async () => {
    await flushInitialCart([]);

    service.addToCart(PLATE_1);
    TestBed.tick();
    const firstPut = httpTesting.expectOne('http://localhost:8000/cart/plate-1');
    firstPut.flush({ result: 'plate-1 added to the cart' });

    await flushMicrotasksAndEffects();
    httpTesting.expectOne('http://localhost:8000/cart').flush([PLATE_1]);
    await flushMicrotasksAndEffects();

    service.addToCart(PLATE_1);
    TestBed.tick();
    const secondPut = httpTesting.expectOne('http://localhost:8000/cart/plate-1');
    expect(secondPut.request.method).toBe('PUT');
    secondPut.flush({ result: 'plate-1 added to the cart' });

    await flushMicrotasksAndEffects();
    httpTesting.expectOne('http://localhost:8000/cart').flush([PLATE_1]);
    await flushMicrotasksAndEffects();
  });

  it('cancels an in-flight PUT when addToCart is called again before completion', async () => {
    await flushInitialCart([]);

    service.addToCart(PLATE_1);
    TestBed.tick();
    const firstReq = httpTesting.expectOne('http://localhost:8000/cart/plate-1');
    expect(firstReq.cancelled).toBe(false);

    service.addToCart(PLATE_2);
    TestBed.tick();

    expect(firstReq.cancelled).toBe(true);
    const secondReq = httpTesting.expectOne('http://localhost:8000/cart/plate-2');
    expect(secondReq.request.method).toBe('PUT');
    secondReq.flush({ result: 'plate-2 added to the cart' });

    await flushMicrotasksAndEffects();
    httpTesting.expectOne('http://localhost:8000/cart').flush([PLATE_2]);
    await flushMicrotasksAndEffects();
  });

  it('sets error status and skips reload when PUT fails', async () => {
    await flushInitialCart([]);

    service.addToCart(PLATE_1);
    TestBed.tick();

    const putReq = httpTesting.expectOne('http://localhost:8000/cart/plate-1');
    putReq.flush('Server error', { status: 500, statusText: 'Internal Server Error' });

    await flushMicrotasksAndEffects();
    httpTesting.expectNone('http://localhost:8000/cart');
    expect(service.cartMutation.status()).toBe('error');
  });
});
