import React from 'react';
import {Link} from 'react-router-dom';
import moment from 'moment';

const WarrantyListItem = ({id, category, number, item, model, serialNumber, startDate, duration, invoice, other}) => (
    <tr>
        <td className="list__edit">
            <Link to={`/edit/${id}`}><img src="/images/edit.svg" className="svg" alt="Edytuj"/></Link>
        </td>
        <td data-label="K/S" className="list__unbreakable">{category === 'buy' ? 'Kupno' : 'Sprzedaż'}</td>
        <td data-label="Numer Stickera">{number}</td>
        <td data-label="Przedmiot">{item}</td>
        <td data-label="Model">{model}</td>
        <td data-label="Numer Seryjny">{serialNumber}</td>
        <td data-label="Data" className="list__unbreakable">{moment(startDate).format('DD-MM-YYYY')}</td>
        <td data-label="Okres Gwarancji">{duration}</td>
        <td data-label="Faktura">{invoice}</td>
        <td data-label="Inne">{other}</td>
    </tr>
);

export default WarrantyListItem;
