import { effect, Service, signal } from '@angular/core';
import { httpResource, HttpResourceRequest } from '@angular/common/http';
import { LicensePlate } from './license-plate';

@Service()
export class CartService {
  private readonly cartUpdateRequest = signal<HttpResourceRequest | undefined>(undefined);

  readonly cartContents = httpResource<LicensePlate[]>(() => 'http://localhost:8000/cart', {
    defaultValue: []
  });

  readonly cartMutation = httpResource<{ result: string }>(() => this.cartUpdateRequest());

  private readonly updateDone = effect(() => {
    if (this.cartMutation.status() === 'resolved') {
      this.cartContents.reload();
    }
  });

  addToCart(plate: LicensePlate): void {
    this.cartUpdateRequest.set({
      url: `http://localhost:8000/cart/${plate._id}`,
      method: 'PUT',
      body: null
    });
  }

  removeFromCart(plate: LicensePlate): void {
    this.cartUpdateRequest.set({
      url: `http://localhost:8000/cart/${plate._id}`,
      method: 'DELETE'
    });
  }
}
