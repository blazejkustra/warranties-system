import React from 'react';
import {connect} from 'react-redux';
import WarrantyForm from './WarrantyForm';
import {startEditWarranty, startRemoveWarranty} from '../actions/warranty';
import OptionModal from "./OptionModal";
import NotFoundPage from './NotFoundPage';
import notifyWhenSlow, { OFFLINE_MESSAGE } from '../utils/notifyWhenSlow';

export class WarrantyEditPage extends React.Component {
    state = {
        selectedOptionRemove: undefined,
        selectedOptionReturn: undefined,
        removing: false,
        removeError: ''
    }

    handleClearSelectedOptionRemove = () => {
        this.setState(() => ({ selectedOptionRemove: undefined }));
    }

    handleClearSelectedOptionReturn = () => {
        this.setState(() => ({ selectedOptionReturn: undefined }));
    }

    onSubmit = (warranty) => {
        return this.props.startEditWarranty(this.props.warranty.id, warranty)
            .then(() => this.props.history.push('/'));
    };

    onRemove = () => {
        this.setState(() => ({ selectedOptionRemove: 'Czy na pewno chcesz usunąć?' }));
    };

    onRemoveConfirm = () => {
        this.setState(() => ({ removing: true, removeError: '' }));
        notifyWhenSlow(this.props.startRemoveWarranty(this.props.warranty.id), () => this.showRemoveError(OFFLINE_MESSAGE))
            .then(() => this.props.history.push('/'))
            .catch(() => {
                this.setState(() => ({ removing: false }));
                this.showRemoveError('Nie udało się usunąć gwarancji. Spróbuj ponownie.');
            });
    };

    showRemoveError = (removeError) => {
        this.setState(() => ({ removeError, selectedOptionRemove: undefined }));
    };

    onReturn = () => {
        this.setState(() => ({ selectedOptionReturn: 'Czy na pewno chcesz wrócić?' }));
    };

    onReturnConfirm = () => {
        this.props.history.push('/');
    };

    render() {
        if (!this.props.warranty) return <NotFoundPage />;

        return (
            <div>
                <div className="page-header">
                    <div className="content-container">
                        <h1 className="page-header__title">Edycja</h1>
                    </div>
                </div>
                <div className="content-container">
                    <WarrantyForm warranty={this.props.warranty} onSubmit={this.onSubmit}/>
                    {this.state.removeError && <p className="form__error" role="alert">{this.state.removeError}</p>}
                    <div>
                        <button className="button button--secondary" onClick={this.onRemove} disabled={this.state.removing}>Usuń</button>
                    </div>
                    <div>
                        <button className="button button--tertiary" onClick={this.onReturn}>Wróć</button>
                    </div>
                </div>
                <OptionModal
                    onConfirm={this.onRemoveConfirm}
                    disabled={this.state.removing}
                    selectedOption={this.state.selectedOptionRemove}
                    handleClearSelectedOption={this.handleClearSelectedOptionRemove}
                />
                <OptionModal
                    onConfirm={this.onReturnConfirm}
                    selectedOption={this.state.selectedOptionReturn}
                    handleClearSelectedOption={this.handleClearSelectedOptionReturn}
                />
            </div>
        );
    };
};

const mapStateToProps = (state, props) => ({
    warranty: state.warranties.find((warranty) => warranty.id === props.match.params.id)
});

const mapDispatchToProps = (dispatch) => ({
    startEditWarranty: (id, warranty) => dispatch(startEditWarranty(id, warranty)),
    startRemoveWarranty: (id) => dispatch(startRemoveWarranty(id))
});

export default connect(mapStateToProps, mapDispatchToProps)(WarrantyEditPage)