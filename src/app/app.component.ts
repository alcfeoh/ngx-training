import { Component, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { LicensePlate } from './license-plate';
import { CartService } from './cart.service';
import { JumbotronComponent } from './jumbotron/jumbotron.component';
import { LicensePlateComponent } from './license-plate/license-plate.component';
import { CartViewComponent } from './cart-view/cart-view.component';

@Component({
  selector: 'app-root',
  imports: [JumbotronComponent, LicensePlateComponent, CartViewComponent],
  templateUrl: './app.component.html'
})
export class AppComponent {
  readonly activeView = signal<'store' | 'cart'>('store');
  readonly cartService = inject(CartService);

  readonly licensePlates = httpResource<LicensePlate[]>(() => 'http://localhost:8000/data', {
    defaultValue: []
  });

  addToCart(plate: LicensePlate): void {
    this.cartService.addToCart(plate);
  }
}
