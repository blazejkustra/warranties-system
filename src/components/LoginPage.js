import React from 'react';
import { connect } from 'react-redux';
import { startLogin } from '../actions/auth';

export class LoginPage extends React.Component {
  state = { error: '' };

  onLogin = () => {
    this.setState(() => ({ error: '' }));
    return this.props.startLogin().catch(() => {
      this.setState(() => ({ error: 'Nie udało się zalogować. Spróbuj ponownie.' }));
    });
  };

  render() {
    return (
      <div className="box-layout">
        <div className="box-layout__box">
          <h1 className="box-layout__title">Dekanex</h1>
          {this.state.error && <p className="form__error" role="alert">{this.state.error}</p>}
          <button className="button" onClick={this.onLogin}>Login with Google</button>
        </div>
      </div>
    );
  }
}

const mapDispatchToProps = (dispatch) => ({
  startLogin: () => dispatch(startLogin())
});

export default connect(undefined, mapDispatchToProps)(LoginPage);
